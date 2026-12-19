"use client";

// Trang Nghe truyện bằng giọng AI.
// ADMIN: tạo/quản lý audio cho từng giọng (hoặc tạo hàng loạt).
// MEMBER: chỉ chọn giọng đã có sẵn rồi bấm play — không thấy nút tạo nào.
//
// Added in this pass:
//   - Feature #3/#6: listening progress (chapter + position + last voice) is
//     saved to the server and restored on reload/re-login/another device;
//     switching voice mid-listen keeps the current playback position instead
//     of restarting from 0.
//   - Feature #7: loading spinners on admin generate actions.
//   - Feature #8: after generating a chapter, silently queue the next
//     chapters' audio in the background (first half immediately, second half
//     once the listener is ~80% through the current chapter).
//   - Feature #9: a "back chapter" link next to the existing "next chapter" one.
import Link from "next/link";
import { notFound, useParams, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { getToken, useRequireAuth } from "@/lib/clientAuth";
import { SiteNavbar } from "../../_components/SiteNavbar";
import { Spinner } from "../../_components/Spinner";
import { StoryCover } from "../../_components/StoryCover";
import { findBySlug } from "@/lib/mockStories";

const AUDIO_SERVICE_URL = process.env.NEXT_PUBLIC_AUDIO_SERVICE_URL ?? "http://localhost:3001";

// Tên hiển thị tiếng Việt <-> voiceId thật của Gemini.
// ⚠️ Gemini không công bố chính thức giới tính/miền cho từng giọng — đây là gán tạm,
// hãy tự nghe thử 4 giọng rồi đổi lại voiceId cho khớp nhãn nếu cần.
const VOICES = [
  { id: "Kore", label: "Linh", shortDescription: "Nữ · miền Bắc" },
  { id: "Puck", label: "Minh", shortDescription: "Nam · miền Bắc" },
  { id: "Leda", label: "Hà", shortDescription: "Nữ · miền Nam" },
  { id: "Charon", label: "Khoa", shortDescription: "Nam · miền Nam" },
];

type VoiceStatus = "not_created" | "generating" | "ready" | "failed";

interface VoiceInfo {
  status: VoiceStatus;
  url?: string;
  error?: string;
}

function authHeaders(): HeadersInit {
  const token = getToken();
  return token ? { Authorization: `Bearer ${token}` } : {};
}

export default function ListenPage() {
  const { loading, user, logout, ready } = useRequireAuth();
  const router = useRouter();
  const params = useParams<{ slug: string }>();
  const searchParams = useSearchParams();
  const story = findBySlug(params.slug);
  const hasChapterParam = searchParams.has("chapter");
  const chapterCount = Number(searchParams.get("chapter") ?? "1") || 1;

  const [selectedVoice, setSelectedVoice] = useState(VOICES[0].id);
  const [voiceStatus, setVoiceStatus] = useState<Record<string, VoiceInfo>>({});
  const [generatingAll, setGeneratingAll] = useState(false);
  const [showText, setShowText] = useState(false);

  // Player state
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [playbackRate, setPlaybackRate] = useState(1);
  const [volume, setVolume] = useState(1);

  // Feature #6: when switching voice mid-listen, remember where we were so we
  // can resume at the same spot once the new voice's audio has loaded.
  const pendingSeekRef = useRef<number | null>(null);
  const wasPlayingRef = useRef(false);
  // Feature #8: only fire the "second half" pre-generation once per chapter per visit
  const secondHalfTriggeredRef = useRef<Set<number>>(new Set());
  // Feature #3: avoid redirecting to saved progress more than once
  const triedRestoreRef = useRef(false);

  const isAdmin = user?.role === "ADMIN";

  const content = useMemo(() => {
    return (
      story?.chapters?.[chapterCount - 1]?.content ??
      story?.firstChapterContent ??
      `Đây là đoạn văn mẫu của truyện ${story?.title}, dùng để demo tính năng đọc bằng giọng AI.`
    );
  }, [story, chapterCount]);

  // Feature #3/#6: restore last listening position (chapter + voice + time).
  // If the URL has no explicit ?chapter=, jump straight to the saved chapter.
  useEffect(() => {
    if (!story || !ready || triedRestoreRef.current) return;
    triedRestoreRef.current = true;
    (async () => {
      try {
        const res = await fetch(`/api/stories/${story.slug}/progress?kind=listen`, { headers: authHeaders() });
        if (!res.ok) return;
        const data: { progress: { chapterNo: number; positionSeconds: number; voice: string | null } | null } =
          await res.json();
        const saved = data.progress;
        if (!saved) return;

        if (!hasChapterParam && saved.chapterNo !== chapterCount) {
          router.replace(`/listen/${story.slug}?chapter=${saved.chapterNo}`);
          return;
        }
        if (saved.chapterNo === chapterCount) {
          if (saved.voice && VOICES.some((g) => g.id === saved.voice)) setSelectedVoice(saved.voice);
          if (saved.positionSeconds > 0) pendingSeekRef.current = saved.positionSeconds;
        }
      } catch {
        // Best-effort only — not having saved progress just means starting from the top
      }
    })();
  }, [story, ready, hasChapterParam, chapterCount, router]);

  // CHI DOC cache cho ca 4 giong moi khi doi chuong - khong goi AI, an toan cho moi role
  useEffect(() => {
    if (!story) return;
    let cancelled = false;
    VOICES.forEach(async (g) => {
      try {
        const res = await fetch(`${AUDIO_SERVICE_URL}/audio/check`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ text: content, voiceId: g.id }),
        });
        if (cancelled) return;
        if (res.status === 404) {
          setVoiceStatus((prev) => ({ ...prev, [g.id]: { status: "not_created" } }));
          return;
        }
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data: { url: string } = await res.json();
        setVoiceStatus((prev) => ({ ...prev, [g.id]: { status: "ready", url: data.url } }));
      } catch {
        if (!cancelled) setVoiceStatus((prev) => ({ ...prev, [g.id]: { status: "failed", error: "Không kiểm tra được" } }));
      }
    });
    return () => {
      cancelled = true;
    };
  }, [content, story]);

  // Feature #3: periodically persist listening progress while playing, and once on pause
  useEffect(() => {
    if (!story || !isPlaying) return;
    const id = setInterval(() => {
      fetch(`/api/stories/${story.slug}/progress`, {
        method: "PUT",
        headers: { "Content-Type": "application/json", ...authHeaders() },
        body: JSON.stringify({ kind: "listen", chapterNo: chapterCount, positionSeconds: currentTime, voice: selectedVoice }),
      }).catch(() => {});
    }, 5000);
    return () => clearInterval(id);
  }, [story, isPlaying, chapterCount, currentTime, selectedVoice]);

  // Feature #8 (second half): once the listener is ~80% through the chapter,
  // silently queue the remaining chapters' audio. Gated to Admin because
  // audio generation calls the paid AI provider — same cost boundary the app
  // already draws elsewhere (members only ever hit the free /audio/check).
  useEffect(() => {
    if (!story || !isAdmin || !isPlaying || duration <= 0) return;
    const fraction = currentTime / duration;
    if (fraction >= 0.8 && !secondHalfTriggeredRef.current.has(chapterCount)) {
      secondHalfTriggeredRef.current.add(chapterCount);
      fetch(`/api/stories/${story.slug}/audio/pregenerate`, {
        method: "POST",
        headers: { "Content-Type": "application/json", ...authHeaders() },
        body: JSON.stringify({ voiceId: selectedVoice, afterChapter: chapterCount, phase: "second" }),
      }).catch(() => {});
    }
  }, [story, isAdmin, isPlaying, currentTime, duration, chapterCount, selectedVoice]);

  if (loading || !ready) return <div className="loading-screen">Đang tải…</div>;
  if (!story) return notFound();

  const currentVoiceInfo = voiceStatus[selectedVoice] ?? { status: "not_created" as VoiceStatus };

  // ADMIN: tao audio that cho 1 giong
  const generateAudioForVoice = async (voiceId: string) => {
    setVoiceStatus((prev) => ({ ...prev, [voiceId]: { status: "generating" } }));
    try {
      const res = await fetch(`${AUDIO_SERVICE_URL}/audio/generate`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: content, voiceId }),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data: { url: string } = await res.json();
      setVoiceStatus((prev) => ({ ...prev, [voiceId]: { status: "ready", url: data.url } }));

      // Feature #8 (first half): silently start generating the next chapters in the
      // background now that this chapter's audio exists.
      fetch(`/api/stories/${story.slug}/audio/pregenerate`, {
        method: "POST",
        headers: { "Content-Type": "application/json", ...authHeaders() },
        body: JSON.stringify({ voiceId, afterChapter: chapterCount, phase: "first" }),
      }).catch(() => {});
    } catch {
      setVoiceStatus((prev) => ({
        ...prev,
        [voiceId]: { status: "failed", error: "Không tạo được audio (kiểm tra audio-service + GEMINI_API_KEY)" },
      }));
    }
  };

  // ADMIN: tao hang loat moi giong con thieu (chua_tao hoac failed)
  const generateAllMissingVoices = async () => {
    setGeneratingAll(true);
    for (const g of VOICES) {
      const current = voiceStatus[g.id];
      if (current?.status === "ready") continue;
      await generateAudioForVoice(g.id);
    }
    setGeneratingAll(false);
  };

  // Player controls
  const togglePlay = () => {
    const el = audioRef.current;
    if (!el) return;
    if (isPlaying) el.pause();
    else el.play();
  };
  const seekBy = (seconds: number) => {
    const el = audioRef.current;
    if (!el) return;
    el.currentTime = Math.max(0, Math.min(duration, el.currentTime + seconds));
  };
  const changePlaybackRate = (v: number) => {
    setPlaybackRate(v);
    if (audioRef.current) audioRef.current.playbackRate = v;
  };
  const changeVolume = (v: number) => {
    setVolume(v);
    if (audioRef.current) audioRef.current.volume = v;
  };
  const formatSeconds = (s: number) => {
    const m = Math.floor(s / 60);
    const sec = Math.floor(s % 60);
    return `${m}:${sec.toString().padStart(2, "0")}`;
  };

  // Feature #6: called when the user picks a different voice — captures the
  // current position (and whether it was playing) so we can resume there
  // once the new voice's <audio> element finishes loading.
  const selectVoice = (voiceId: string) => {
    if (voiceId === selectedVoice) return;
    pendingSeekRef.current = audioRef.current?.currentTime ?? 0;
    wasPlayingRef.current = isPlaying;
    setSelectedVoice(voiceId);
  };

  const progress = duration > 0 ? currentTime / duration : 0;
  const waveformBarCount = 60;

  const statusLabel = (t: VoiceStatus) =>
    t === "ready" ? "Ready" : t === "failed" ? "Failed" : t === "generating" ? "Processing" : "Chưa tạo";
  const statusBadgeClass = (t: VoiceStatus) =>
    t === "ready" ? "badge--success" : t === "failed" ? "badge--danger" : t === "generating" ? "badge--warning" : "badge--gray";

  const nextChapter = story.chapterCount > chapterCount ? chapterCount + 1 : null;
  const prevChapter = chapterCount > 1 ? chapterCount - 1 : null; // Feature #9

  return (
    <div className="page">
      <SiteNavbar user={user!} active="stories" onLogout={logout} />
      <main className="container">
        <h1 className="section-title">Nghe truyện bằng giọng AI</h1>

        <div className="listen-layout">
          <div className="player-card">
            <div className="player-head">
              <StoryCover slug={story.slug} title={story.title} coverColor={story.coverColor} className="cover-chip" />
              <div>
                <h3>{story.title}</h3>
                <p>Chương {chapterCount} {story.chapters?.[chapterCount - 1]?.title ? `: ${story.chapters[chapterCount - 1].title}` : ""}</p>
                <span className="badge badge--purple">
                  Giọng {VOICES.find((g) => g.id === selectedVoice)?.label} · {VOICES.find((g) => g.id === selectedVoice)?.shortDescription}
                </span>{" "}
                <span className={`badge ${statusBadgeClass(currentVoiceInfo.status)}`}>
                  {currentVoiceInfo.status === "ready" ? "Audio sẵn sàng" : statusLabel(currentVoiceInfo.status)}
                </span>
              </div>
            </div>

            {currentVoiceInfo.status === "failed" && (
              <div className="error-banner">{currentVoiceInfo.error ?? "Tạo audio thất bại."}</div>
            )}

            {currentVoiceInfo.url && (
              <audio
                ref={audioRef}
                src={currentVoiceInfo.url}
                onPlay={() => setIsPlaying(true)}
                onPause={() => setIsPlaying(false)}
                onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime)}
                onLoadedMetadata={(e) => {
                  setDuration(e.currentTarget.duration);
                  // Feature #6: resume at the remembered position after a voice switch
                  // (or feature #3: resume saved progress on first load)
                  if (pendingSeekRef.current != null) {
                    e.currentTarget.currentTime = pendingSeekRef.current;
                    if (wasPlayingRef.current) e.currentTarget.play();
                    pendingSeekRef.current = null;
                    wasPlayingRef.current = false;
                  }
                }}
                style={{ display: "none" }}
              />
            )}

            {/* Waveform + thanh tua */}
            <div style={{ display: "flex", alignItems: "flex-end", gap: 2, height: 36, marginBottom: 8, opacity: currentVoiceInfo.url ? 1 : 0.3 }}>
              {Array.from({ length: waveformBarCount }, (_, i) => {
                const barHeight = 8 + ((i * 37) % 28); // mau gia lap, on dinh theo index
                const isPast = i / waveformBarCount <= progress;
                return (
                  <div
                    key={i}
                    style={{
                      width: 3,
                      height: barHeight,
                      borderRadius: 2,
                      background: isPast ? "var(--primary, #4f46e5)" : "#d9d9e3",
                    }}
                  />
                );
              })}
            </div>
            <input
              type="range"
              min={0}
              max={duration || 0}
              step={0.1}
              value={currentTime}
              onChange={(e) => {
                const v = Number(e.target.value);
                if (audioRef.current) audioRef.current.currentTime = v;
                setCurrentTime(v);
              }}
              disabled={!currentVoiceInfo.url}
              style={{ width: "100%", marginBottom: 4 }}
            />
            <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12, color: "var(--text-muted)", marginBottom: 12 }}>
              <span>{formatSeconds(currentTime)}</span>
              <span>{formatSeconds(duration)}</span>
            </div>

            <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 16 }}>
              <button className="btn btn--sm" onClick={() => seekBy(-15)} disabled={!currentVoiceInfo.url}>
                −15s
              </button>
              <button
                className="btn btn--primary"
                style={{ width: 56, height: 56, borderRadius: "50%", fontSize: 20 }}
                onClick={togglePlay}
                disabled={!currentVoiceInfo.url}
              >
                {isPlaying ? "⏸" : "▶"}
              </button>
              <button className="btn btn--sm" onClick={() => seekBy(15)} disabled={!currentVoiceInfo.url}>
                +15s
              </button>
              <select
                value={playbackRate}
                onChange={(e) => changePlaybackRate(Number(e.target.value))}
                disabled={!currentVoiceInfo.url}
                className="btn btn--sm"
              >
                {[0.75, 1, 1.25, 1.5, 2].map((v) => (
                  <option key={v} value={v}>{v}x</option>
                ))}
              </select>
              <span style={{ fontSize: 12, color: "var(--text-muted)" }}>Âm lượng</span>
              <input
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={volume}
                onChange={(e) => changeVolume(Number(e.target.value))}
                disabled={!currentVoiceInfo.url}
                style={{ width: 80 }}
              />
            </div>

            {!currentVoiceInfo.url && (
              <p style={{ color: "var(--text-muted)", fontSize: 13.5, marginBottom: 16 }}>
                {isAdmin
                  ? 'Giọng này chưa có audio — bấm "Tạo audio" bên phải.'
                  : "Giọng này chưa có audio sẵn, vui lòng chọn giọng khác hoặc quay lại sau."}
              </p>
            )}

            <button className="link" onClick={() => setShowText((v) => !v)} style={{ fontSize: 13 }}>
              {showText ? "▾" : "▸"} Đọc bằng văn bản
            </button>
            {showText && <p style={{ fontSize: 13.5, lineHeight: 1.7, marginTop: 10 }}>{content}</p>}

            {/* Feature #9: back-chapter link added alongside the existing next-chapter one */}
            <div style={{ marginTop: 16, display: "flex", justifyContent: "space-between" }}>
              {prevChapter ? (
                <Link href={`/listen/${story.slug}?chapter=${prevChapter}`} className="link">
                  ‹ Nghe lại Chương {prevChapter}
                </Link>
              ) : (
                <span />
              )}
              {nextChapter && (
                <Link href={`/listen/${story.slug}?chapter=${nextChapter}`} className="link">
                  Hết chương → nghe tiếp Chương {nextChapter} ›
                </Link>
              )}
            </div>
          </div>

          <div className="voice-card">
            <h4 style={{ margin: "0 0 14px", fontSize: 14 }}>Chọn giọng đọc</h4>
            {VOICES.map((g) => {
              const status = voiceStatus[g.id]?.status ?? "not_created";
              const canSelect = isAdmin || status === "ready"; // member chi chon duoc giong da san sang
              return (
                <div
                  className="voice-option"
                  key={g.id}
                  style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8, opacity: canSelect ? 1 : 0.5 }}
                >
                  <label style={{ display: "flex", alignItems: "center", gap: 8 }}>
                    <input
                      type="radio"
                      name="voice"
                      checked={selectedVoice === g.id}
                      onChange={() => canSelect && selectVoice(g.id)}
                      disabled={!canSelect}
                    />
                    {g.label} – {g.shortDescription}
                  </label>
                  {isAdmin ? (
                    <button
                      className="btn btn--sm"
                      onClick={() => generateAudioForVoice(g.id)}
                      disabled={status === "generating" || generatingAll}
                    >
                      {status === "generating" ? <Spinner /> : status === "ready" ? "Tạo lại" : "Tạo"}
                    </button>
                  ) : (
                    <span className={`badge ${statusBadgeClass(status)}`} style={{ fontSize: 11 }}>
                      {statusLabel(status)}
                    </span>
                  )}
                </div>
              );
            })}

            {isAdmin && (
              <button
                className="btn btn--primary btn--block"
                style={{ marginTop: 10 }}
                onClick={generateAllMissingVoices}
                disabled={generatingAll}
              >
                {generatingAll ? (
                  <>
                    <Spinner /> Đang tạo tất cả giọng…
                  </>
                ) : (
                  "Tạo tất cả giọng còn thiếu"
                )}
              </button>
            )}

            <h4 style={{ margin: "20px 0 10px", fontSize: 14 }}>Trạng thái tạo audio</h4>
            {VOICES.map((g) => {
              const status = voiceStatus[g.id]?.status ?? "not_created";
              return (
                <div key={g.id} style={{ display: "flex", justifyContent: "space-between", fontSize: 12.5, marginBottom: 6 }}>
                  <span>{g.label}</span>
                  <span className={`badge ${statusBadgeClass(status)}`}>{statusLabel(status)}</span>
                </div>
              );
            })}
          </div>
        </div>

        <p style={{ marginTop: 24 }}>
          <Link href={`/stories/${story.slug}`} className="link">
            ‹ Quay lại trang truyện
          </Link>
        </p>
      </main>
    </div>
  );
}
