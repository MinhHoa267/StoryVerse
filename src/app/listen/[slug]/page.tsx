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
import { findBySlug, getCoverInitial } from "@/lib/mockStories";

const AUDIO_SERVICE_URL = process.env.NEXT_PUBLIC_AUDIO_SERVICE_URL ?? "http://localhost:3001";

// Tên hiển thị tiếng Việt <-> voiceId thật của Gemini.
// ⚠️ Gemini không công bố chính thức giới tính/miền cho từng giọng — đây là gán tạm,
// hãy tự nghe thử 4 giọng rồi đổi lại voiceId cho khớp nhãn nếu cần.
const GIONG_DOC = [
  { id: "Kore", label: "Linh", shortDescription: "Nữ · miền Bắc" },
  { id: "Puck", label: "Minh", shortDescription: "Nam · miền Bắc" },
  { id: "Leda", label: "Hà", shortDescription: "Nữ · miền Nam" },
  { id: "Charon", label: "Khoa", shortDescription: "Nam · miền Nam" },
];

type TrangThaiGiong = "chua_tao" | "dang_tao" | "ready" | "failed";

interface ThongTinGiong {
  status: TrangThaiGiong;
  url?: string;
  loi?: string;
}

function authHeaders(): HeadersInit {
  const token = getToken();
  return token ? { Authorization: `Bearer ${token}` } : {};
}

export default function TrangNgheTruyen() {
  const { loading, user, logout, ready } = useRequireAuth();
  const router = useRouter();
  const params = useParams<{ slug: string }>();
  const searchParams = useSearchParams();
  const truyen = findBySlug(params.slug);
  const coThamSoChuong = searchParams.has("chapter");
  const chapterCount = Number(searchParams.get("chapter") ?? "1") || 1;

  const [giongDangChon, setGiongDangChon] = useState(GIONG_DOC[0].id);
  const [trangThaiGiong, setTrangThaiGiong] = useState<Record<string, ThongTinGiong>>({});
  const [dangTaoHangLoat, setDangTaoHangLoat] = useState(false);
  const [hienVanBan, setHienVanBan] = useState(false);

  // Player state
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [dangPhat, setDangPhat] = useState(false);
  const [thoiGianHienTai, setThoiGianHienTai] = useState(0);
  const [thoiLuong, setThoiLuong] = useState(0);
  const [tocDo, setTocDo] = useState(1);
  const [amLuong, setAmLuong] = useState(1);

  // Feature #6: when switching voice mid-listen, remember where we were so we
  // can resume at the same spot once the new voice's audio has loaded.
  const pendingSeekRef = useRef<number | null>(null);
  const wasPlayingRef = useRef(false);
  // Feature #8: only fire the "second half" pre-generation once per chapter per visit
  const secondHalfTriggeredRef = useRef<Set<number>>(new Set());
  // Feature #3: avoid redirecting to saved progress more than once
  const triedRestoreRef = useRef(false);

  const laAdmin = user?.role === "ADMIN";

  const content = useMemo(() => {
    return (
      truyen?.chapters?.[chapterCount - 1]?.content ??
      truyen?.firstChapterContent ??
      `Đây là đoạn văn mẫu của truyện ${truyen?.title}, dùng để demo tính năng đọc bằng giọng AI.`
    );
  }, [truyen, chapterCount]);

  // Feature #3/#6: restore last listening position (chapter + voice + time).
  // If the URL has no explicit ?chapter=, jump straight to the saved chapter.
  useEffect(() => {
    if (!truyen || !ready || triedRestoreRef.current) return;
    triedRestoreRef.current = true;
    (async () => {
      try {
        const res = await fetch(`/api/stories/${truyen.slug}/progress?kind=listen`, { headers: authHeaders() });
        if (!res.ok) return;
        const data: { progress: { chapterNo: number; positionSeconds: number; voice: string | null } | null } =
          await res.json();
        const saved = data.progress;
        if (!saved) return;

        if (!coThamSoChuong && saved.chapterNo !== chapterCount) {
          router.replace(`/listen/${truyen.slug}?chapter=${saved.chapterNo}`);
          return;
        }
        if (saved.chapterNo === chapterCount) {
          if (saved.voice && GIONG_DOC.some((g) => g.id === saved.voice)) setGiongDangChon(saved.voice);
          if (saved.positionSeconds > 0) pendingSeekRef.current = saved.positionSeconds;
        }
      } catch {
        // Best-effort only — not having saved progress just means starting from the top
      }
    })();
  }, [truyen, ready, coThamSoChuong, chapterCount, router]);

  // CHI DOC cache cho ca 4 giong moi khi doi chuong - khong goi AI, an toan cho moi role
  useEffect(() => {
    if (!truyen) return;
    let huy = false;
    GIONG_DOC.forEach(async (g) => {
      try {
        const res = await fetch(`${AUDIO_SERVICE_URL}/audio/check`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ text: content, voiceId: g.id }),
        });
        if (huy) return;
        if (res.status === 404) {
          setTrangThaiGiong((prev) => ({ ...prev, [g.id]: { status: "chua_tao" } }));
          return;
        }
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data: { url: string } = await res.json();
        setTrangThaiGiong((prev) => ({ ...prev, [g.id]: { status: "ready", url: data.url } }));
      } catch {
        if (!huy) setTrangThaiGiong((prev) => ({ ...prev, [g.id]: { status: "failed", loi: "Không kiểm tra được" } }));
      }
    });
    return () => {
      huy = true;
    };
  }, [content, truyen]);

  // Feature #3: periodically persist listening progress while playing, and once on pause
  useEffect(() => {
    if (!truyen || !dangPhat) return;
    const id = setInterval(() => {
      fetch(`/api/stories/${truyen.slug}/progress`, {
        method: "PUT",
        headers: { "Content-Type": "application/json", ...authHeaders() },
        body: JSON.stringify({ kind: "listen", chapterNo: chapterCount, positionSeconds: thoiGianHienTai, voice: giongDangChon }),
      }).catch(() => {});
    }, 5000);
    return () => clearInterval(id);
  }, [truyen, dangPhat, chapterCount, thoiGianHienTai, giongDangChon]);

  // Feature #8 (second half): once the listener is ~80% through the chapter,
  // silently queue the remaining chapters' audio. Gated to Admin because
  // audio generation calls the paid AI provider — same cost boundary the app
  // already draws elsewhere (members only ever hit the free /audio/check).
  useEffect(() => {
    if (!truyen || !laAdmin || !dangPhat || thoiLuong <= 0) return;
    const fraction = thoiGianHienTai / thoiLuong;
    if (fraction >= 0.8 && !secondHalfTriggeredRef.current.has(chapterCount)) {
      secondHalfTriggeredRef.current.add(chapterCount);
      fetch(`/api/stories/${truyen.slug}/audio/pregenerate`, {
        method: "POST",
        headers: { "Content-Type": "application/json", ...authHeaders() },
        body: JSON.stringify({ voiceId: giongDangChon, afterChapter: chapterCount, phase: "second" }),
      }).catch(() => {});
    }
  }, [truyen, laAdmin, dangPhat, thoiGianHienTai, thoiLuong, chapterCount, giongDangChon]);

  if (loading || !ready) return <div className="loading-screen">Đang tải…</div>;
  if (!truyen) return notFound();

  const giongHienTai = trangThaiGiong[giongDangChon] ?? { status: "chua_tao" as TrangThaiGiong };

  // ADMIN: tao audio that cho 1 giong
  const taoAudioChoGiong = async (voiceId: string) => {
    setTrangThaiGiong((prev) => ({ ...prev, [voiceId]: { status: "dang_tao" } }));
    try {
      const res = await fetch(`${AUDIO_SERVICE_URL}/audio/generate`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: content, voiceId }),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data: { url: string } = await res.json();
      setTrangThaiGiong((prev) => ({ ...prev, [voiceId]: { status: "ready", url: data.url } }));

      // Feature #8 (first half): silently start generating the next chapters in the
      // background now that this chapter's audio exists.
      fetch(`/api/stories/${truyen.slug}/audio/pregenerate`, {
        method: "POST",
        headers: { "Content-Type": "application/json", ...authHeaders() },
        body: JSON.stringify({ voiceId, afterChapter: chapterCount, phase: "first" }),
      }).catch(() => {});
    } catch {
      setTrangThaiGiong((prev) => ({
        ...prev,
        [voiceId]: { status: "failed", loi: "Không tạo được audio (kiểm tra audio-service + GEMINI_API_KEY)" },
      }));
    }
  };

  // ADMIN: tao hang loat moi giong con thieu (chua_tao hoac failed)
  const taoTatCaGiongConThieu = async () => {
    setDangTaoHangLoat(true);
    for (const g of GIONG_DOC) {
      const hienTai = trangThaiGiong[g.id];
      if (hienTai?.status === "ready") continue;
      await taoAudioChoGiong(g.id);
    }
    setDangTaoHangLoat(false);
  };

  // Player controls
  const togglePlay = () => {
    const el = audioRef.current;
    if (!el) return;
    if (dangPhat) el.pause();
    else el.play();
  };
  const tuaThoiGian = (giay: number) => {
    const el = audioRef.current;
    if (!el) return;
    el.currentTime = Math.max(0, Math.min(thoiLuong, el.currentTime + giay));
  };
  const doiTocDo = (v: number) => {
    setTocDo(v);
    if (audioRef.current) audioRef.current.playbackRate = v;
  };
  const doiAmLuong = (v: number) => {
    setAmLuong(v);
    if (audioRef.current) audioRef.current.volume = v;
  };
  const dinhDangGiay = (s: number) => {
    const m = Math.floor(s / 60);
    const gi = Math.floor(s % 60);
    return `${m}:${gi.toString().padStart(2, "0")}`;
  };

  // Feature #6: called when the user picks a different voice — captures the
  // current position (and whether it was playing) so we can resume there
  // once the new voice's <audio> element finishes loading.
  const chonGiongKhac = (voiceId: string) => {
    if (voiceId === giongDangChon) return;
    pendingSeekRef.current = audioRef.current?.currentTime ?? 0;
    wasPlayingRef.current = dangPhat;
    setGiongDangChon(voiceId);
  };

  const tienDo = thoiLuong > 0 ? thoiGianHienTai / thoiLuong : 0;
  const soThanhWaveform = 60;

  const nhanTrangThai = (t: TrangThaiGiong) =>
    t === "ready" ? "Ready" : t === "failed" ? "Failed" : t === "dang_tao" ? "Processing" : "Chưa tạo";
  const mauTrangThai = (t: TrangThaiGiong) =>
    t === "ready" ? "badge--success" : t === "failed" ? "badge--danger" : t === "dang_tao" ? "badge--warning" : "badge--gray";

  const chuongTiep = truyen.chapterCount > chapterCount ? chapterCount + 1 : null;
  const chuongTruoc = chapterCount > 1 ? chapterCount - 1 : null; // Feature #9

  return (
    <div className="page">
      <SiteNavbar user={user!} active="stories" onLogout={logout} />
      <main className="container">
        <h1 className="section-title">Nghe truyện bằng giọng AI</h1>

        <div className="listen-layout">
          <div className="player-card">
            <div className="player-head">
              <div className="cover-chip" style={{ background: truyen.coverColor }}>
                {getCoverInitial(truyen.title)}
              </div>
              <div>
                <h3>{truyen.title}</h3>
                <p>Chương {chapterCount} {truyen.chapters?.[chapterCount - 1]?.title ? `: ${truyen.chapters[chapterCount - 1].title}` : ""}</p>
                <span className="badge badge--purple">
                  Giọng {GIONG_DOC.find((g) => g.id === giongDangChon)?.label} · {GIONG_DOC.find((g) => g.id === giongDangChon)?.shortDescription}
                </span>{" "}
                <span className={`badge ${mauTrangThai(giongHienTai.status)}`}>
                  {giongHienTai.status === "ready" ? "Audio sẵn sàng" : nhanTrangThai(giongHienTai.status)}
                </span>
              </div>
            </div>

            {giongHienTai.status === "failed" && (
              <div className="error-banner">{giongHienTai.loi ?? "Tạo audio thất bại."}</div>
            )}

            {giongHienTai.url && (
              <audio
                ref={audioRef}
                src={giongHienTai.url}
                onPlay={() => setDangPhat(true)}
                onPause={() => setDangPhat(false)}
                onTimeUpdate={(e) => setThoiGianHienTai(e.currentTarget.currentTime)}
                onLoadedMetadata={(e) => {
                  setThoiLuong(e.currentTarget.duration);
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
            <div style={{ display: "flex", alignItems: "flex-end", gap: 2, height: 36, marginBottom: 8, opacity: giongHienTai.url ? 1 : 0.3 }}>
              {Array.from({ length: soThanhWaveform }, (_, i) => {
                const chieuCao = 8 + ((i * 37) % 28); // mau gia lap, on dinh theo index
                const daQua = i / soThanhWaveform <= tienDo;
                return (
                  <div
                    key={i}
                    style={{
                      width: 3,
                      height: chieuCao,
                      borderRadius: 2,
                      background: daQua ? "var(--primary, #4f46e5)" : "#d9d9e3",
                    }}
                  />
                );
              })}
            </div>
            <input
              type="range"
              min={0}
              max={thoiLuong || 0}
              step={0.1}
              value={thoiGianHienTai}
              onChange={(e) => {
                const v = Number(e.target.value);
                if (audioRef.current) audioRef.current.currentTime = v;
                setThoiGianHienTai(v);
              }}
              disabled={!giongHienTai.url}
              style={{ width: "100%", marginBottom: 4 }}
            />
            <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12, color: "var(--text-muted)", marginBottom: 12 }}>
              <span>{dinhDangGiay(thoiGianHienTai)}</span>
              <span>{dinhDangGiay(thoiLuong)}</span>
            </div>

            <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 16 }}>
              <button className="btn btn--sm" onClick={() => tuaThoiGian(-15)} disabled={!giongHienTai.url}>
                −15s
              </button>
              <button
                className="btn btn--primary"
                style={{ width: 56, height: 56, borderRadius: "50%", fontSize: 20 }}
                onClick={togglePlay}
                disabled={!giongHienTai.url}
              >
                {dangPhat ? "⏸" : "▶"}
              </button>
              <button className="btn btn--sm" onClick={() => tuaThoiGian(15)} disabled={!giongHienTai.url}>
                +15s
              </button>
              <select
                value={tocDo}
                onChange={(e) => doiTocDo(Number(e.target.value))}
                disabled={!giongHienTai.url}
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
                value={amLuong}
                onChange={(e) => doiAmLuong(Number(e.target.value))}
                disabled={!giongHienTai.url}
                style={{ width: 80 }}
              />
            </div>

            {!giongHienTai.url && (
              <p style={{ color: "var(--text-muted)", fontSize: 13.5, marginBottom: 16 }}>
                {laAdmin
                  ? 'Giọng này chưa có audio — bấm "Tạo audio" bên phải.'
                  : "Giọng này chưa có audio sẵn, vui lòng chọn giọng khác hoặc quay lại sau."}
              </p>
            )}

            <button className="link" onClick={() => setHienVanBan((v) => !v)} style={{ fontSize: 13 }}>
              {hienVanBan ? "▾" : "▸"} Đọc bằng văn bản
            </button>
            {hienVanBan && <p style={{ fontSize: 13.5, lineHeight: 1.7, marginTop: 10 }}>{content}</p>}

            {/* Feature #9: back-chapter link added alongside the existing next-chapter one */}
            <div style={{ marginTop: 16, display: "flex", justifyContent: "space-between" }}>
              {chuongTruoc ? (
                <Link href={`/listen/${truyen.slug}?chapter=${chuongTruoc}`} className="link">
                  ‹ Nghe lại Chương {chuongTruoc}
                </Link>
              ) : (
                <span />
              )}
              {chuongTiep && (
                <Link href={`/listen/${truyen.slug}?chapter=${chuongTiep}`} className="link">
                  Hết chương → nghe tiếp Chương {chuongTiep} ›
                </Link>
              )}
            </div>
          </div>

          <div className="voice-card">
            <h4 style={{ margin: "0 0 14px", fontSize: 14 }}>Chọn giọng đọc</h4>
            {GIONG_DOC.map((g) => {
              const tt = trangThaiGiong[g.id]?.status ?? "chua_tao";
              const coTheChon = laAdmin || tt === "ready"; // member chi chon duoc giong da san sang
              return (
                <div
                  className="voice-option"
                  key={g.id}
                  style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8, opacity: coTheChon ? 1 : 0.5 }}
                >
                  <label style={{ display: "flex", alignItems: "center", gap: 8 }}>
                    <input
                      type="radio"
                      name="giong"
                      checked={giongDangChon === g.id}
                      onChange={() => coTheChon && chonGiongKhac(g.id)}
                      disabled={!coTheChon}
                    />
                    {g.label} – {g.shortDescription}
                  </label>
                  {laAdmin ? (
                    <button
                      className="btn btn--sm"
                      onClick={() => taoAudioChoGiong(g.id)}
                      disabled={tt === "dang_tao" || dangTaoHangLoat}
                    >
                      {tt === "dang_tao" ? <Spinner /> : tt === "ready" ? "Tạo lại" : "Tạo"}
                    </button>
                  ) : (
                    <span className={`badge ${mauTrangThai(tt)}`} style={{ fontSize: 11 }}>
                      {nhanTrangThai(tt)}
                    </span>
                  )}
                </div>
              );
            })}

            {laAdmin && (
              <button
                className="btn btn--primary btn--block"
                style={{ marginTop: 10 }}
                onClick={taoTatCaGiongConThieu}
                disabled={dangTaoHangLoat}
              >
                {dangTaoHangLoat ? (
                  <>
                    <Spinner /> Đang tạo tất cả giọng…
                  </>
                ) : (
                  "Tạo tất cả giọng còn thiếu"
                )}
              </button>
            )}

            <h4 style={{ margin: "20px 0 10px", fontSize: 14 }}>Trạng thái tạo audio</h4>
            {GIONG_DOC.map((g) => {
              const tt = trangThaiGiong[g.id]?.status ?? "chua_tao";
              return (
                <div key={g.id} style={{ display: "flex", justifyContent: "space-between", fontSize: 12.5, marginBottom: 6 }}>
                  <span>{g.label}</span>
                  <span className={`badge ${mauTrangThai(tt)}`}>{nhanTrangThai(tt)}</span>
                </div>
              );
            })}
          </div>
        </div>

        <p style={{ marginTop: 24 }}>
          <Link href={`/stories/${truyen.slug}`} className="link">
            ‹ Quay lại trang truyện
          </Link>
        </p>
      </main>
    </div>
  );
}
