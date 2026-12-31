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
//   - User-requested: a chapter list that auto-loads more as you scroll, with a
//     loading spinner + rough "còn lại ~Ns" estimate on chapters whose audio is
//     still being generated in the background, and a bell notification (via
//     the existing notifications system) once a chapter's audio finishes,
//     which navigates straight to that chapter when clicked.
import Link from "next/link";
import { notFound, useParams, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { FiChevronDown, FiChevronLeft, FiChevronRight, FiPause, FiPlay } from "react-icons/fi";
import { getToken, useRequireAuth } from "@/lib/clientAuth";
import { SiteNavbar } from "../../_components/SiteNavbar";
import { Spinner } from "../../_components/Spinner";
import { StoryCover } from "../../_components/StoryCover";
import { VinylPlayer } from "../../_components/VinylPlayer";
import { findBySlug, type Story } from "@/lib/mockStories";
// (type Story cũng dùng để gõ kiểu cho truyện thật fetch từ /api/stories/:slug bên dưới)

const AUDIO_SERVICE_URL = process.env.NEXT_PUBLIC_AUDIO_SERVICE_URL ?? "http://localhost:3001";

// User-requested feature: giữ lại giây đang nghe + giọng đang nghe ngay cả khi
// người dùng tắt HẲN trình duyệt rồi mở lại — lưu vào localStorage (theo từng
// truyện), độc lập với tiến độ đã lưu trên server (feature #3/#6 cũ ở trên).
// Dùng cùng cách đặt tên/khuôn mẫu với READER_PREFS_KEY ở trang đọc truyện.
interface ListenPrefs {
  chapterNo: number;
  voice: string;
  positionSeconds: number;
  playbackRate: number;
  volume: number;
}

function listenPrefsKey(slug: string): string {
  return `storyverse:listen-prefs:${slug}`;
}

function loadListenPrefs(slug: string): ListenPrefs | null {
  if (typeof window === "undefined") return null; // SSR: chưa có localStorage
  try {
    const raw = localStorage.getItem(listenPrefsKey(slug));
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (typeof parsed.voice !== "string") return null;
    return {
      chapterNo: typeof parsed.chapterNo === "number" ? parsed.chapterNo : 1,
      voice: parsed.voice,
      positionSeconds: typeof parsed.positionSeconds === "number" ? parsed.positionSeconds : 0,
      playbackRate: typeof parsed.playbackRate === "number" ? parsed.playbackRate : 1,
      volume: typeof parsed.volume === "number" ? parsed.volume : 1,
    };
  } catch {
    return null;
  }
}

function saveListenPrefs(slug: string, prefs: ListenPrefs) {
  try {
    localStorage.setItem(listenPrefsKey(slug), JSON.stringify(prefs));
  } catch {
    // Trình duyệt chặn localStorage (chế độ ẩn danh, hết quota...) — bỏ qua,
    // không phải lỗi nghiêm trọng vì vẫn còn tiến độ lưu trên server.
  }
}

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

// Lấy nội dung của MỘT chương bất kỳ (không chỉ chương hiện tại) — dùng khi
// kiểm tra trạng thái audio của cả danh sách chương. Cùng thứ tự ưu tiên với
// audioController.ts (chapters[] thật > firstChapterContent > văn bản mẫu).
function getChapterContent(story: Story, chapterNo: number): string {
  return (
    story.chapters?.[chapterNo - 1]?.content ??
    story.firstChapterContent ??
    `Đây là đoạn văn mẫu của truyện ${story.title}, chương ${chapterNo}.`
  );
}

// Danh sách chương: số chương hiển thị ban đầu, và mỗi lần "tải thêm" (tự động
// khi cuộn tới cuối danh sách).
const CHAPTER_PAGE_SIZE = 20;
// Chỉ là ước lượng hiển thị cho vui mắt khi đang chờ audio tạo ngầm xong — audio-
// service không trả về ETA thật nên không thể hiển thị số giây chính xác.
const GENERATE_ESTIMATE_SECONDS = 25;

export default function ListenPage() {
  const { loading, user, logout, ready } = useRequireAuth();
  const router = useRouter();
  const params = useParams<{ slug: string }>();
  const searchParams = useSearchParams();
  const staticStory = findBySlug(params.slug);
  // Ưu tiên bản THẬT trong DB nếu có — truyện mẫu có thể đã được Admin "đồng
  // bộ" vào DB (ensureMockStoriesSeeded) rồi sửa/thêm chương ở đó, nên bản DB
  // mới nhất mới đúng. Chỉ dùng bản tĩnh khi DB chưa có (chưa đồng bộ).
  const [dbStory, setDbStory] = useState<Story | null>(null);
  const [dbStoryChecked, setDbStoryChecked] = useState(false);
  // Truyện đã đồng bộ vào DB nhưng đang bị Admin "Ẩn" -> KHÔNG rơi về bản mẫu
  // tĩnh (coi như không tồn tại thật sự).
  const [forceHidden, setForceHidden] = useState(false);
  const story = dbStory ?? (forceHidden ? undefined : staticStory) ?? undefined;
  const hasChapterParam = searchParams.has("chapter");
  const chapterCount = Number(searchParams.get("chapter") ?? "1") || 1;

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch(`/api/stories/${params.slug}`);
        if (cancelled) return;
        if (res.ok) {
          const data: { story: Story } = await res.json();
          setDbStory(data.story);
        } else {
          const data = await res.json().catch(() => null);
          if (data?.error?.code === "STORY_HIDDEN") setForceHidden(true);
        }
      } finally {
        if (!cancelled) setDbStoryChecked(true);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [params.slug, staticStory]);

  // Lazy initializer: đọc localStorage ngay lần render đầu (client-only) thay vì
  // luôn bắt đầu từ mặc định rồi mới "giật" lại khi hiệu ứng khôi phục chạy —
  // nhờ vậy giọng/tốc độ/âm lượng đang dùng vẫn đúng kể cả khi mở lại sau khi
  // đã tắt hẳn trình duyệt, không cần chờ gọi API tiến độ trên server.
  const [selectedVoice, setSelectedVoice] = useState(() => loadListenPrefs(params.slug)?.voice ?? VOICES[0].id);
  const [voiceStatus, setVoiceStatus] = useState<Record<string, VoiceInfo>>({});
  const [generatingAll, setGeneratingAll] = useState(false);
  const [showText, setShowText] = useState(false);

  // Player state
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [playbackRate, setPlaybackRate] = useState(() => loadListenPrefs(params.slug)?.playbackRate ?? 1);
  const [volume, setVolume] = useState(() => loadListenPrefs(params.slug)?.volume ?? 1);

  // Feature #6: when switching voice mid-listen, remember where we were so we
  // can resume at the same spot once the new voice's audio has loaded.
  const pendingSeekRef = useRef<number | null>(null);
  const wasPlayingRef = useRef(false);
  // Feature #8: only fire the "second half" pre-generation once per chapter per visit
  const secondHalfTriggeredRef = useRef<Set<number>>(new Set());
  // Feature #3: avoid redirecting to saved progress more than once
  const triedRestoreRef = useRef(false);
  // Luôn đọc được selectedVoice MỚI NHẤT bên trong các callback bất đồng bộ
  // (markChaptersQueued được gọi từ .then() của 1 fetch đã bắt đầu ở render
  // trước đó — nếu đọc thẳng biến selectedVoice sẽ bị "stale closure").
  const selectedVoiceRef = useRef(selectedVoice);
  useEffect(() => {
    selectedVoiceRef.current = selectedVoice;
  }, [selectedVoice]);

  // Danh sách chương (tự load thêm) + trạng thái audio của từng chương theo
  // giọng đang chọn, dùng để hiện icon loading/đếm ngược và bắn thông báo khi
  // 1 chương vừa tạo audio ngầm xong.
  const [visibleChapterCount, setVisibleChapterCount] = useState(CHAPTER_PAGE_SIZE);
  const [chapterStatus, setChapterStatus] = useState<Record<number, VoiceStatus>>({});
  // Bug fix (user-reported "không có hiệu ứng loading khi tạo ngầm"): khoá dưới
  // đây TRƯỚC ĐÂY chỉ là chapterNo (không phân biệt giọng nào) — nên khi admin
  // tạo audio ngầm cho 1 giọng KHÁC với giọng đang chọn ở panel bên trái, panel
  // danh sách chương (vốn chỉ hiển thị trạng thái của giọng ĐANG CHỌN) sẽ bị
  // đánh dấu "đang tạo ngầm" nhầm sang giọng không liên quan, rồi ngay lượt
  // poll kế tiếp lại bị ghi đè thành "Sẵn sàng"/"Chưa tạo" theo đúng trạng thái
  // thật của giọng đang chọn — tạo cảm giác hiệu ứng "đang tạo" không hề xuất
  // hiện. Khoá theo `${voiceId}:${chapterNo}` để tách biệt hẳn theo từng giọng.
  const chapterGenStartRef = useRef<Record<string, number>>({}); // `${voiceId}:${chapterNo}` -> Date.now() khi thấy "generating"
  const notifiedRef = useRef<Set<string>>(new Set()); // `${chapterNo}:${voiceId}` đã báo chuông rồi, tránh báo trùng
  const loadMoreSentinelRef = useRef<HTMLDivElement | null>(null);
  // /audio/check chỉ phân biệt được "đã có" (200) hay "chưa có" (404) — service
  // không trả về trạng thái "đang xử lý" thật. Nên chỉ coi 1 chương là "đang tạo
  // ngầm" khi CHÍNH trang này vừa gửi yêu cầu pregenerate cho nó (ghi lại ở đây
  // từ phản hồi {queued, chapters} của pregenerateAudioController); nếu không,
  // "chưa có audio" đơn thuần hiển thị là "Chưa tạo", không có icon loading.
  const queuedChaptersRef = useRef<Set<string>>(new Set()); // `${voiceId}:${chapterNo}`
  // Tăng mỗi giây (chỉ khi có chương đang "generating") để ép re-render, nhờ đó
  // số giây ước lượng còn lại hiển thị giảm dần dù nó được TÍNH từ timestamp
  // chứ không lưu trực tiếp trong state (tránh lệch giờ khi tab bị throttle).
  const [, forceTick] = useState(0);

  // Ghi nhận các chương vừa được xếp hàng tạo audio ngầm CHO 1 GIỌNG CỤ THỂ
  // (phản hồi từ pregenerateAudioController) và cập nhật UI ngay (icon loading
  // hiện liền, không phải chờ tới lần poll 5s kế tiếp) — nhưng chỉ cập nhật
  // chapterStatus (thứ đang hiển thị) nếu giọng đó TRÙNG với giọng đang chọn
  // lúc này; nếu không, vẫn ghi nhớ (để khi người dùng chuyển sang đúng giọng
  // đó, panel danh sách chương lập tức biết là nó đang tạo ngầm).
  const markChaptersQueued = (chapterNos: number[], voiceId: string) => {
    if (chapterNos.length === 0) return;
    const now = Date.now();
    for (const n of chapterNos) {
      const key = `${voiceId}:${n}`;
      queuedChaptersRef.current.add(key);
      if (!(key in chapterGenStartRef.current)) chapterGenStartRef.current[key] = now;
    }
    if (voiceId === selectedVoiceRef.current) {
      setChapterStatus((prev) => {
        const next = { ...prev };
        for (const n of chapterNos) next[n] = "generating";
        return next;
      });
    }
    forceTick((t) => t + 1);
  };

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
  //
  // User-requested addition: trước khi chờ server trả lời, dùng ngay bản lưu
  // trong localStorage (đã có sẵn tức thì, không cần mạng) — nếu server sau đó
  // trả về tiến độ khác (ví dụ đăng nhập từ máy khác), nó vẫn ghi đè lại như cũ.
  //
  // Bug fix (user-reported "F5 mất tiến trình nghe"): effect này TRƯỚC ĐÂY chờ
  // `ready` (phải đợi gọi API /api/auth/me xác thực xong xuôi — có độ trễ
  // mạng thật) mới chạy, trong khi effect kiểm tra "audio đã có sẵn chưa"
  // (/audio/check, gọi thẳng tới audio-service chạy local, gần như tức thì)
  // lại không chờ gì cả. Audio-service trả lời xong trước, thẻ <audio> được
  // gắn vào DOM và tua vị trí NGAY (onLoadedMetadata) — trong khi
  // pendingSeekRef vẫn còn là null vì effect này chưa kịp chạy — nên luôn tua
  // về 0 thay vì đúng giây đã lưu. Bỏ điều kiện chờ `ready`: phần đọc
  // localStorage không thật sự cần biết người dùng đã xác thực xong hay chưa,
  // nên effect chạy ngay khi `story` có, luôn chạy trước effect kiểm tra audio
  // (cùng 1 lượt render/commit, theo đúng thứ tự khai báo) -> hết race.
  useEffect(() => {
    if (!story || triedRestoreRef.current) return;
    triedRestoreRef.current = true;

    const local = loadListenPrefs(story.slug);
    if (local) {
      if (!hasChapterParam && local.chapterNo !== chapterCount) {
        router.replace(`/listen/${story.slug}?chapter=${local.chapterNo}`);
      } else if (local.chapterNo === chapterCount && local.positionSeconds > 0) {
        pendingSeekRef.current = local.positionSeconds;
      }
    }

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
  }, [story, hasChapterParam, chapterCount, router]);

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

  // User-requested: tự động load thêm chương khi cuộn tới cuối danh sách.
  useEffect(() => {
    const el = loadMoreSentinelRef.current;
    if (!el || !story || visibleChapterCount >= story.chapterCount) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setVisibleChapterCount((n) => Math.min(story.chapterCount, n + CHAPTER_PAGE_SIZE));
        }
      },
      { rootMargin: "200px" },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [story, visibleChapterCount]);

  // User-requested: kiểm tra trạng thái audio (theo giọng đang chọn) của TOÀN BỘ
  // chương đang hiển thị trong danh sách, định kỳ — để hiện icon loading/đếm
  // ngược cho chương đang tạo ngầm, và phát hiện lúc nó chuyển sang "ready" để
  // bắn thông báo chuông (chỉ 1 lần mỗi chương+giọng, nhờ notifiedRef).
  useEffect(() => {
    if (!story) return;
    let cancelled = false;

    const checkAll = async () => {
      const chapterNumbers = Array.from({ length: visibleChapterCount }, (_, i) => i + 1);
      const results = await Promise.all(
        chapterNumbers.map(async (chapterNo) => {
          try {
            const res = await fetch(`${AUDIO_SERVICE_URL}/audio/check`, {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ text: getChapterContent(story, chapterNo), voiceId: selectedVoice }),
            });
            if (res.status === 404) return [chapterNo, "not_ready"] as const;
            if (!res.ok) throw new Error(`HTTP ${res.status}`);
            return [chapterNo, "ready"] as const;
          } catch {
            return [chapterNo, "unknown"] as const; // audio-service không trả lời lần này -> giữ nguyên trạng thái cũ
          }
        }),
      );
      if (cancelled) return;

      setChapterStatus((prev) => {
        const next = { ...prev };
        let anyGenerating = false;
        for (const [chapterNo, outcome] of results) {
          if (outcome === "unknown") continue; // không rõ ràng -> không đổi, tránh nhấp nháy sai
          const was = prev[chapterNo];
          const key = `${selectedVoice}:${chapterNo}`;
          const status: VoiceStatus =
            outcome === "ready" ? "ready" : queuedChaptersRef.current.has(key) ? "generating" : "not_created";
          next[chapterNo] = status;

          if (status === "generating") {
            anyGenerating = true;
            if (!(key in chapterGenStartRef.current)) chapterGenStartRef.current[key] = Date.now();
          } else {
            delete chapterGenStartRef.current[key];
          }

          // Phát hiện chuyển từ "đang tạo ngầm" sang "ready" -> báo chuông
          if (status === "ready" && was === "generating") {
            queuedChaptersRef.current.delete(key);
            const notifyKey = `${chapterNo}:${selectedVoice}`;
            if (!notifiedRef.current.has(notifyKey)) {
              notifiedRef.current.add(notifyKey);
              fetch(`/api/stories/${story.slug}/audio/notify-ready`, {
                method: "POST",
                headers: { "Content-Type": "application/json", ...authHeaders() },
                body: JSON.stringify({ chapterNo, voiceId: selectedVoice }),
              }).catch(() => {});
            }
          }
        }
        if (anyGenerating) forceTick((t) => t + 1);
        return next;
      });
    };

    checkAll();
    const id = setInterval(checkAll, 5000);
    return () => {
      cancelled = true;
      clearInterval(id);
    };
  }, [story, selectedVoice, visibleChapterCount]);

  // Đếm ngược ước lượng (chỉ để trực quan) cho các chương đang "generating" —
  // tick mỗi giây để con số hiển thị giảm dần.
  useEffect(() => {
    const hasGenerating = Object.values(chapterStatus).includes("generating");
    if (!hasGenerating) return;
    const id = setInterval(() => forceTick((t) => t + 1), 1000);
    return () => clearInterval(id);
  }, [chapterStatus]);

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

  // User-requested addition: luôn ghi lại giây đang nghe + giọng đang nghe (và
  // tốc độ/âm lượng) vào localStorage mỗi khi có gì thay đổi — không phụ thuộc
  // isPlaying như effect lưu server ở trên, nên kể cả khi đang tạm dừng (pause)
  // giá trị vẫn được cập nhật, và vẫn còn nguyên sau khi tắt hẳn trình duyệt.
  useEffect(() => {
    if (!story) return;
    saveListenPrefs(story.slug, {
      chapterNo: chapterCount,
      voice: selectedVoice,
      positionSeconds: currentTime,
      playbackRate,
      volume,
    });
  }, [story, chapterCount, selectedVoice, currentTime, playbackRate, volume]);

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
      })
        .then((res) => (res.ok ? res.json() : null))
        .then((data: { queued: number; chapters: number[] } | null) => {
          if (data?.chapters?.length) markChaptersQueued(data.chapters, selectedVoice);
        })
        .catch(() => {});
    }
  }, [story, isAdmin, isPlaying, currentTime, duration, chapterCount, selectedVoice]);

  if (loading || !ready || !dbStoryChecked) return <div className="loading-screen">Đang tải…</div>;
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
      })
        .then((res) => (res.ok ? res.json() : null))
        .then((data: { queued: number; chapters: number[] } | null) => {
          if (data?.chapters?.length) markChaptersQueued(data.chapters, voiceId);
        })
        .catch(() => {});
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
            {/* User-requested: đưa hiệu ứng đĩa xoay sang BÊN PHẢI khung (chữ bên
                trái) và phóng to lên — đổi thứ tự trong JSX vì .player-head là
                flex container nên thứ tự DOM quyết định luôn thứ tự hiển thị. */}
            <div className="player-head">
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
              <VinylPlayer
                slug={story.slug}
                title={story.title}
                coverColor={story.coverColor}
                coverUrl={story.coverUrl}
                isPlaying={isPlaying}
                onToggle={togglePlay}
              />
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
                  // User-requested addition: mỗi <audio> mới (đổi giọng, đổi
                  // chương) đều bắt đầu lại từ playbackRate/volume mặc định của
                  // trình duyệt — áp lại tốc độ + âm lượng đã lưu để giữ đúng
                  // cài đặt của người dùng xuyên suốt.
                  e.currentTarget.playbackRate = playbackRate;
                  e.currentTarget.volume = volume;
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
                {isPlaying ? <FiPause aria-hidden="true" /> : <FiPlay aria-hidden="true" />}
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
              {showText ? <FiChevronDown aria-hidden="true" /> : <FiChevronRight aria-hidden="true" />} Đọc bằng văn bản
            </button>
            {showText && <p style={{ fontSize: 13.5, lineHeight: 1.7, marginTop: 10 }}>{content}</p>}

            {/* Feature #9: back-chapter link added alongside the existing next-chapter one */}
            <div style={{ marginTop: 16, display: "flex", justifyContent: "space-between" }}>
              {prevChapter ? (
                <Link href={`/listen/${story.slug}?chapter=${prevChapter}`} className="link">
                  <FiChevronLeft aria-hidden="true" /> Nghe lại Chương {prevChapter}
                </Link>
              ) : (
                <span />
              )}
              {nextChapter && (
                <Link href={`/listen/${story.slug}?chapter=${nextChapter}`} className="link">
                  Hết chương → nghe tiếp Chương {nextChapter} <FiChevronRight aria-hidden="true" />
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

        {/* User-requested: danh sách chương (tự load thêm khi cuộn tới cuối),
            hiện icon loading + số giây ước lượng còn lại cho chương đang được
            tạo audio ngầm; chương nào tạo xong sẽ tự chuyển sang "Sẵn sàng" và
            đồng thời có thông báo chuông (xem SiteNavbar) để bấm nhảy tới thẳng. */}
        <div className="chapter-list-card" style={{ marginTop: 20 }}>
          <h4 style={{ margin: "0 0 12px", fontSize: 14 }}>Danh sách chương ({story.chapterCount})</h4>
          <div style={{ maxHeight: 360, overflowY: "auto" }}>
            {Array.from({ length: Math.min(visibleChapterCount, story.chapterCount) }, (_, i) => i + 1).map((n) => {
              const status = chapterStatus[n];
              const genStart = chapterGenStartRef.current[`${selectedVoice}:${n}`];
              const remaining =
                status === "generating" && genStart
                  ? Math.max(3, GENERATE_ESTIMATE_SECONDS - Math.floor((Date.now() - genStart) / 1000))
                  : null;
              const chapterTitle = story.chapters?.[n - 1]?.title;
              return (
                <Link
                  key={n}
                  href={`/listen/${story.slug}?chapter=${n}`}
                  className="chapter-list-row"
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    padding: "9px 4px",
                    borderBottom: "1px solid var(--border)",
                    fontSize: 13.5,
                    fontWeight: n === chapterCount ? 700 : 400,
                    color: "inherit",
                  }}
                >
                  <span>
                    Chương {n}
                    {chapterTitle ? `: ${chapterTitle}` : ""}
                  </span>
                  {status === "generating" ? (
                    <span style={{ display: "flex", alignItems: "center", gap: 6, color: "var(--text-muted)", fontSize: 12 }}>
                      <Spinner /> Đang tạo ngầm… {remaining != null ? `~${remaining}s` : ""}
                    </span>
                  ) : status === "ready" ? (
                    <span className="badge badge--success">Sẵn sàng</span>
                  ) : (
                    <span style={{ fontSize: 12, color: "var(--text-muted)" }}>Chưa tạo</span>
                  )}
                </Link>
              );
            })}
            {visibleChapterCount < story.chapterCount ? (
              <div ref={loadMoreSentinelRef} style={{ textAlign: "center", padding: 10, fontSize: 12, color: "var(--text-muted)" }}>
                Đang tải thêm chương…
              </div>
            ) : (
              <div style={{ textAlign: "center", padding: 10, fontSize: 12, color: "var(--text-muted)" }}>
                Đã hiển thị hết {story.chapterCount} chương.
              </div>
            )}
          </div>
        </div>

        <p style={{ marginTop: 24 }}>
          <Link href={`/stories/${story.slug}`} className="link">
            <FiChevronLeft aria-hidden="true" /> Quay lại trang truyện
          </Link>
        </p>
      </main>
    </div>
  );
}
