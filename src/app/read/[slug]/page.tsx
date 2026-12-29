"use client";

// Trang Đọc truyện — nội dung chương lấy từ dữ liệu mẫu, cỡ chữ/chế độ nền chạy thật (state).
import Link from "next/link";
import { notFound, useParams, useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useRef, useState } from "react";
import { FiChevronLeft, FiChevronRight, FiType } from "react-icons/fi";
import { getToken, useRequireAuth } from "@/lib/clientAuth";
import { findBySlug, type Story } from "@/lib/mockStories";

function authHeaders(): HeadersInit {
  const token = getToken();
  return token ? { Authorization: `Bearer ${token}` } : {};
}

const THEMES = ["light", "dark"] as const;
type Theme = (typeof THEMES)[number];
const THEME_LABEL: Record<Theme, string> = { light: "Sáng", dark: "Tối" };

// Feature #1: remember the reader's font size + theme across reloads.
// Stored in localStorage (per browser) since these are device-level display
// preferences, not account data — this keeps it instant with no API round trip.
const READER_PREFS_KEY = "storyverse:reader-prefs";

interface ReaderPrefs {
  fontSize: number;
  theme: Theme;
}

function loadReaderPrefs(): ReaderPrefs {
  const fallback: ReaderPrefs = { fontSize: 18, theme: "light" };
  if (typeof window === "undefined") return fallback; // SSR: no localStorage yet
  try {
    const raw = localStorage.getItem(READER_PREFS_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    return {
      fontSize: typeof parsed.fontSize === "number" ? parsed.fontSize : fallback.fontSize,
      theme: THEMES.includes(parsed.theme) ? parsed.theme : fallback.theme,
    };
  } catch {
    return fallback;
  }
}

function saveReaderPrefs(prefs: ReaderPrefs) {
  try {
    localStorage.setItem(READER_PREFS_KEY, JSON.stringify(prefs));
  } catch {
    // Storage unavailable (private mode, quota, etc.) — not persisting is an
    // acceptable fallback, not worth surfacing an error to the reader for.
  }
}

// useSearchParams() bắt buộc phải nằm trong <Suspense> khi build production (Next.js 16)
export default function ReadPageWrapper() {
  return (
    <Suspense fallback={<div className="loading-screen">Đang tải…</div>}>
      <ReadPage />
    </Suspense>
  );
}

function ReadPage() {
  const { loading, user, ready } = useRequireAuth();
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
  const chapterCount = Number(searchParams.get("chapter") ?? 1);
  // Feature #3: avoid redirecting to saved progress more than once per visit
  const triedRestoreRef = useRef(false);
  // User-requested: giữ nguyên vị trí đang đọc (không chỉ số chương) khi tải
  // lại trang — tránh bị nhảy về đầu trang/header mỗi lần F5. Lưu theo TỶ LỆ
  // đã cuộn (0.0–1.0), không phải số pixel tuyệt đối, để không bị lệch khi
  // đổi cỡ chữ hoặc màn hình khác nhau giữa các lần đọc.
  const pendingScrollFractionRef = useRef<number | null>(null);
  const appliedScrollForChapterRef = useRef<number | null>(null);
  const scrollSaveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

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

  // Lazy initializer: read saved prefs once on first render (client-only), instead
  // of always starting at the hardcoded defaults and flashing them before reload.
  const [fontSize, setFontSize] = useState(() => loadReaderPrefs().fontSize);
  const [theme, setTheme] = useState<Theme>(() => loadReaderPrefs().theme);

  // Persist on every change so a reload (or closing the tab) keeps the reader's choice
  useEffect(() => {
    saveReaderPrefs({ fontSize, theme });
  }, [fontSize, theme]);

  // Feature #3: resume reading where the user left off, even after reload or
  // re-login on another device. If the URL has no explicit ?chapter=, jump to
  // the last saved chapter; otherwise just record the new chapter as current.
  const saveProgress = (scrollFraction?: number) => {
    if (!story) return;
    fetch(`/api/stories/${story.slug}/progress`, {
      method: "PUT",
      headers: { "Content-Type": "application/json", ...authHeaders() },
      body: JSON.stringify({ kind: "read", chapterNo: chapterCount, scrollFraction: scrollFraction ?? 0 }),
    }).catch(() => {});
  };

  useEffect(() => {
    if (!story || !ready) return;

    if (!triedRestoreRef.current) {
      triedRestoreRef.current = true;
      (async () => {
        try {
          const res = await fetch(`/api/stories/${story.slug}/progress?kind=read`, { headers: authHeaders() });
          if (res.ok) {
            const data: { progress: { chapterNo: number; scrollFraction?: number } | null } = await res.json();
            if (data.progress) {
              // Ghi nhớ tỷ lệ cuộn ĐÃ LƯU trước khi làm bất cứ gì khác — kể cả
              // nếu phải redirect sang đúng chương đã lưu, hiệu ứng khôi phục
              // cuộn bên dưới (chạy lại sau khi redirect xong) vẫn đọc được.
              pendingScrollFractionRef.current = data.progress.scrollFraction ?? null;
              if (!hasChapterParam && data.progress.chapterNo !== chapterCount) {
                router.replace(`/read/${story.slug}?chapter=${data.progress.chapterNo}`);
                return; // The redirect triggers this effect again for the restored chapter
              }
            }
          }
        } catch {
          // Best-effort — no saved progress just means starting from chapter 1
        } finally {
          saveProgress(); // Record the chapter actually shown (restored or default)
        }
      })();
      return;
    }
    // Save progress whenever the chapter being viewed changes afterwards (new
    // chapter -> bắt đầu lại từ đầu trang là đúng, nên không truyền scrollFraction)
    saveProgress();
  }, [story, ready, chapterCount, hasChapterParam, router]);

  // Khôi phục đúng vị trí đã cuộn (nếu có) MỘT LẦN cho mỗi chương — đợi 1 khung
  // hình để nội dung chương kịp render xong (đo đúng scrollHeight thật).
  useEffect(() => {
    if (!story) return;
    if (appliedScrollForChapterRef.current === chapterCount) return;
    appliedScrollForChapterRef.current = chapterCount;
    const fraction = pendingScrollFractionRef.current;
    pendingScrollFractionRef.current = null;
    if (!fraction || fraction <= 0) return;
    const raf = requestAnimationFrame(() => {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      if (max > 0) window.scrollTo({ top: fraction * max, behavior: "auto" });
    });
    return () => cancelAnimationFrame(raf);
  }, [story, chapterCount]);

  // Tự lưu lại vị trí cuộn mỗi khi người đọc dừng cuộn ~700ms (debounce — không
  // gọi API liên tục theo từng pixel cuộn qua).
  useEffect(() => {
    if (!story || !ready) return;
    const onScroll = () => {
      if (scrollSaveTimerRef.current) clearTimeout(scrollSaveTimerRef.current);
      scrollSaveTimerRef.current = setTimeout(() => {
        const max = document.documentElement.scrollHeight - window.innerHeight;
        const fraction = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
        saveProgress(fraction);
      }, 700);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      if (scrollSaveTimerRef.current) clearTimeout(scrollSaveTimerRef.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- saveProgress đọc story/chapterCount mới nhất qua closure mỗi lần effect này chạy lại (deps đã liệt kê đủ để re-subscribe đúng lúc)
  }, [story, ready, chapterCount]);

  if (loading || !ready || !dbStoryChecked) return <div className="loading-screen">Đang tải…</div>;
  if (!story) return notFound();

  // Ưu tiên nội dung chương thật (chapters) nếu truyện có.
  const realChapter = story.chapters?.[chapterCount - 1];
  const chapterTitle = realChapter?.title ?? story.title;

  let paragraphs: string[];
  if (realChapter) {
    // Chương thật đã có sẵn xuống dòng (\n\n) giữa các đoạn
    paragraphs = realChapter.content.split("\n\n");
  } else {
    // Bug fix: trước đây `story.firstChapterContent` (chỉ viết cho CHƯƠNG 1) bị
    // dùng làm nội dung chung cho MỌI chương của truyện không có mảng `chapters`
    // — nghĩa là chương 2, 3, 4... hiện lại y hệt chương 1. Giờ chỉ dùng nó cho
    // đúng chương 1; các chương khác (và mọi truyện không có nội dung thật nào)
    // dùng đoạn giới thiệu kèm số chương để không bị lặp.
    const introLine =
      chapterCount === 1 && story.firstChapterContent
        ? story.firstChapterContent
        : `Đây là nội dung minh họa (demo) cho chương ${chapterCount} / ${story.chapterCount} của truyện "${story.title}". Khi dự án có module Truyện thật, đoạn văn bản mẫu này sẽ được thay bằng nội dung chương thật lấy từ cơ sở dữ liệu.`;
    // Bug fix: văn bản mẫu cũ chỉ có 1-2 câu nên trang đọc trông rất trống trải
    // (đặc biệt với các truyện 60-130+ chương không có nội dung thật). Thêm 2
    // đoạn hướng dẫn thử tính năng để trang có đủ nội dung, không còn trống.
    paragraphs = [
      introLine,
      `Trong lúc chờ nội dung chương thật, bạn có thể dùng chương demo này để thử các tính năng đã hoàn thiện của StoryVerse: đổi cỡ chữ và chế độ Sáng / Tối ở khung bên phải, bấm "Nghe AI" để chuyển sang nghe giọng đọc AI, hoặc dùng nút "Chương trước" / "Chương sau" bên dưới để kiểm tra tiến độ đọc có được tự động lưu lại hay không.`,
      `Quay lại trang chi tiết truyện để xem mô tả đầy đủ, yêu thích truyện, hoặc để lại bình luận kèm đánh giá sao cho "${story.title}".`,
    ];
  }

  return (
    <div className={`reader--${theme}`} style={{ minHeight: "100vh" }}>
      <div className="reader-top">
        <Link href={`/stories/${story.slug}`} className="link" style={{ color: "inherit" }}>
          <FiChevronLeft aria-hidden="true" /> {story.title}
        </Link>
        <span className="reader-top__title">Chương {chapterCount} / {story.chapterCount}</span>
        <div style={{ display: "flex", gap: 8 }}>
          <button className="btn btn--sm">
            <FiType aria-hidden="true" /> Tùy chỉnh
          </button>
          <Link href={`/listen/${story.slug}`} className="btn btn--sm btn--primary">
            Nghe AI
          </Link>
        </div>
      </div>

      <div className="reader-body">
        <article className="reader-article" style={{ fontSize }}>
          <h2>Chương {chapterCount}: {chapterTitle}</h2>
          {paragraphs.map((p, i) => (
            <p key={i}>{p}</p>
          ))}

          <div className="reader-nav">
            <Link
              href={`/read/${story.slug}?chapter=${Math.max(1, chapterCount - 1)}`}
              className="btn btn--outline"
              aria-disabled={chapterCount <= 1}
            >
              <FiChevronLeft aria-hidden="true" /> Chương trước
            </Link>
            {chapterCount < story.chapterCount ? (
              <Link href={`/read/${story.slug}?chapter=${chapterCount + 1}`} className="btn btn--primary">
                Chương sau <FiChevronRight aria-hidden="true" />
              </Link>
            ) : (
              <span className="btn btn--primary" style={{ opacity: 0.5, cursor: "default", pointerEvents: "none" }}>
                Đã hết chương mới nhất
              </span>
            )}
          </div>
        </article>

        <aside className="reader-side">
          <h4>Tùy chỉnh hiển thị</h4>
          <div className="row-label">Cỡ chữ</div>
          <div className="font-size-ctrl">
            <button onClick={() => setFontSize((c) => Math.max(14, c - 2))}>A-</button>
            <span>{fontSize}</span>
            <button onClick={() => setFontSize((c) => Math.min(28, c + 2))}>A+</button>
          </div>
          <div className="row-label">Chế độ</div>
          <div className="theme-tabs">
            {THEMES.map((t) => (
              <button key={t} className={theme === t ? "active" : ""} onClick={() => setTheme(t)}>
                {THEME_LABEL[t]}
              </button>
            ))}
          </div>
          <p style={{ fontSize: 12, color: "var(--text-muted)", marginTop: 16 }}>
            Lưu theo tài khoản ({user?.role === "ADMIN" ? "Admin" : "Member"})
          </p>
        </aside>
      </div>
    </div>
  );
}
