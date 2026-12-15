"use client";

// Trang Đọc truyện — nội dung chương lấy từ dữ liệu mẫu, cỡ chữ/chế độ nền chạy thật (state).
import Link from "next/link";
import { notFound, useParams, useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useRef, useState } from "react";
import { getToken, useRequireAuth } from "@/lib/clientAuth";
import { findBySlug } from "@/lib/mockStories";

function authHeaders(): HeadersInit {
  const token = getToken();
  return token ? { Authorization: `Bearer ${token}` } : {};
}

const THEMES = ["light", "sepia", "dark"] as const;
type Theme = (typeof THEMES)[number];
const THEME_LABEL: Record<Theme, string> = { light: "Sáng", sepia: "Sepia", dark: "Tối" };

// Feature #1: remember the reader's font size + theme across reloads.
// Stored in localStorage (per browser) since these are device-level display
// preferences, not account data — this keeps it instant with no API round trip.
const READER_PREFS_KEY = "storyverse:reader-prefs";

interface ReaderPrefs {
  fontSize: number;
  theme: Theme;
}

function loadReaderPrefs(): ReaderPrefs {
  const fallback: ReaderPrefs = { fontSize: 18, theme: "sepia" };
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
  const story = findBySlug(params.slug);
  const hasChapterParam = searchParams.has("chapter");
  const chapterCount = Number(searchParams.get("chapter") ?? 1);
  // Feature #3: avoid redirecting to saved progress more than once per visit
  const triedRestoreRef = useRef(false);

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
  useEffect(() => {
    if (!story || !ready) return;
    const saveProgress = () => {
      fetch(`/api/stories/${story.slug}/progress`, {
        method: "PUT",
        headers: { "Content-Type": "application/json", ...authHeaders() },
        body: JSON.stringify({ kind: "read", chapterNo: chapterCount }),
      }).catch(() => {});
    };

    if (!triedRestoreRef.current) {
      triedRestoreRef.current = true;
      (async () => {
        try {
          const res = await fetch(`/api/stories/${story.slug}/progress?kind=read`, { headers: authHeaders() });
          if (res.ok) {
            const data: { progress: { chapterNo: number } | null } = await res.json();
            if (data.progress && !hasChapterParam && data.progress.chapterNo !== chapterCount) {
              router.replace(`/read/${story.slug}?chapter=${data.progress.chapterNo}`);
              return; // The redirect triggers this effect again for the restored chapter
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
    // Save progress whenever the chapter being viewed changes afterwards
    saveProgress();
  }, [story, ready, chapterCount, hasChapterParam, router]);

  if (loading || !ready) return <div className="loading-screen">Đang tải…</div>;
  if (!story) return notFound();

  // Ưu tiên nội dung chương thật (chapters) nếu truyện có; không có thì dùng văn bản mẫu chung
  const realChapter = story.chapters?.[chapterCount - 1];
  const chapterTitle = realChapter?.title ?? story.title;
  const content =
    realChapter?.content ??
    story.firstChapterContent ??
    `Đây là nội dung mẫu cho ${story.title} — chương ${chapterCount}. Khi dự án có module Truyện thật, đoạn này sẽ được thay bằng nội dung chương lấy từ cơ sở dữ liệu.`;
  // Chương thật đã có sẵn xuống dòng (\n\n) giữa các đoạn; văn bản mẫu thì tự tách theo dấu chấm câu
  const paragraphs = realChapter
    ? content.split("\n\n")
    : content.split(". ").reduce<string[]>((acc, sentence, i, arr) => {
        const idx = Math.floor(i / 2);
        acc[idx] = (acc[idx] ? acc[idx] + ". " : "") + sentence + (i < arr.length - 1 ? "." : "");
        return acc;
      }, []);

  return (
    <div className={`reader--${theme}`} style={{ minHeight: "100vh" }}>
      <div className="reader-top">
        <Link href={`/stories/${story.slug}`} className="link" style={{ color: "inherit" }}>
          ‹ {story.title}
        </Link>
        <span className="reader-top__title">Chương {chapterCount} / {story.chapterCount}</span>
        <div style={{ display: "flex", gap: 8 }}>
          <button className="btn btn--sm">Aa Tùy chỉnh</button>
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
              ‹ Chương trước
            </Link>
            {chapterCount < story.chapterCount ? (
              <Link href={`/read/${story.slug}?chapter=${chapterCount + 1}`} className="btn btn--primary">
                Chương sau ›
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
