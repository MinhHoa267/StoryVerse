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

const CHE_DO = ["sang", "sepia", "toi"] as const;
type CheDo = (typeof CHE_DO)[number];
const NHAN_CHE_DO: Record<CheDo, string> = { sang: "Sáng", sepia: "Sepia", toi: "Tối" };

// Feature #1: remember the reader's font size + theme across reloads.
// Stored in localStorage (per browser) since these are device-level display
// preferences, not account data — this keeps it instant with no API round trip.
const READER_PREFS_KEY = "storyverse:reader-prefs";

interface ReaderPrefs {
  fontSize: number;
  theme: CheDo;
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
      theme: CHE_DO.includes(parsed.theme) ? parsed.theme : fallback.theme,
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
export default function TrangDocTruyenWrapper() {
  return (
    <Suspense fallback={<div className="loading-screen">Đang tải…</div>}>
      <TrangDocTruyen />
    </Suspense>
  );
}

function TrangDocTruyen() {
  const { loading, user, ready } = useRequireAuth();
  const router = useRouter();
  const params = useParams<{ slug: string }>();
  const searchParams = useSearchParams();
  const truyen = findBySlug(params.slug);
  const coThamSoChuong = searchParams.has("chapter");
  const chapterCount = Number(searchParams.get("chapter") ?? 1);
  // Feature #3: avoid redirecting to saved progress more than once per visit
  const triedRestoreRef = useRef(false);

  // Lazy initializer: read saved prefs once on first render (client-only), instead
  // of always starting at the hardcoded defaults and flashing them before reload.
  const [coChu, setCoChu] = useState(() => loadReaderPrefs().fontSize);
  const [cheDo, setCheDo] = useState<CheDo>(() => loadReaderPrefs().theme);

  // Persist on every change so a reload (or closing the tab) keeps the reader's choice
  useEffect(() => {
    saveReaderPrefs({ fontSize: coChu, theme: cheDo });
  }, [coChu, cheDo]);

  // Feature #3: resume reading where the user left off, even after reload or
  // re-login on another device. If the URL has no explicit ?chapter=, jump to
  // the last saved chapter; otherwise just record the new chapter as current.
  useEffect(() => {
    if (!truyen || !ready) return;
    const saveProgress = () => {
      fetch(`/api/stories/${truyen.slug}/progress`, {
        method: "PUT",
        headers: { "Content-Type": "application/json", ...authHeaders() },
        body: JSON.stringify({ kind: "read", chapterNo: chapterCount }),
      }).catch(() => {});
    };

    if (!triedRestoreRef.current) {
      triedRestoreRef.current = true;
      (async () => {
        try {
          const res = await fetch(`/api/stories/${truyen.slug}/progress?kind=read`, { headers: authHeaders() });
          if (res.ok) {
            const data: { progress: { chapterNo: number } | null } = await res.json();
            if (data.progress && !coThamSoChuong && data.progress.chapterNo !== chapterCount) {
              router.replace(`/read/${truyen.slug}?chapter=${data.progress.chapterNo}`);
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
  }, [truyen, ready, chapterCount, coThamSoChuong, router]);

  if (loading || !ready) return <div className="loading-screen">Đang tải…</div>;
  if (!truyen) return notFound();

  // Ưu tiên nội dung chương thật (chapters) nếu truyện có; không có thì dùng văn bản mẫu chung
  const chuongThat = truyen.chapters?.[chapterCount - 1];
  const tieuDeChuong = chuongThat?.title ?? truyen.title;
  const content =
    chuongThat?.content ??
    truyen.firstChapterContent ??
    `Đây là nội dung mẫu cho ${truyen.title} — chương ${chapterCount}. Khi dự án có module Truyện thật, đoạn này sẽ được thay bằng nội dung chương lấy từ cơ sở dữ liệu.`;
  // Chương thật đã có sẵn xuống dòng (\n\n) giữa các đoạn; văn bản mẫu thì tự tách theo dấu chấm câu
  const doanVan = chuongThat
    ? content.split("\n\n")
    : content.split(". ").reduce<string[]>((acc, cau, i, arr) => {
        const idx = Math.floor(i / 2);
        acc[idx] = (acc[idx] ? acc[idx] + ". " : "") + cau + (i < arr.length - 1 ? "." : "");
        return acc;
      }, []);

  return (
    <div className={`reader--${cheDo}`} style={{ minHeight: "100vh" }}>
      <div className="reader-top">
        <Link href={`/stories/${truyen.slug}`} className="link" style={{ color: "inherit" }}>
          ‹ {truyen.title}
        </Link>
        <span className="reader-top__title">Chương {chapterCount} / {truyen.chapterCount}</span>
        <div style={{ display: "flex", gap: 8 }}>
          <button className="btn btn--sm">Aa Tùy chỉnh</button>
          <Link href={`/listen/${truyen.slug}`} className="btn btn--sm btn--primary">
            Nghe AI
          </Link>
        </div>
      </div>

      <div className="reader-body">
        <article className="reader-article" style={{ fontSize: coChu }}>
          <h2>Chương {chapterCount}: {tieuDeChuong}</h2>
          {doanVan.map((p, i) => (
            <p key={i}>{p}</p>
          ))}

          <div className="reader-nav">
            <Link
              href={`/read/${truyen.slug}?chapter=${Math.max(1, chapterCount - 1)}`}
              className="btn btn--outline"
              aria-disabled={chapterCount <= 1}
            >
              ‹ Chương trước
            </Link>
            {chapterCount < truyen.chapterCount ? (
              <Link href={`/read/${truyen.slug}?chapter=${chapterCount + 1}`} className="btn btn--primary">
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
            <button onClick={() => setCoChu((c) => Math.max(14, c - 2))}>A-</button>
            <span>{coChu}</span>
            <button onClick={() => setCoChu((c) => Math.min(28, c + 2))}>A+</button>
          </div>
          <div className="row-label">Chế độ</div>
          <div className="theme-tabs">
            {CHE_DO.map((c) => (
              <button key={c} className={cheDo === c ? "active" : ""} onClick={() => setCheDo(c)}>
                {NHAN_CHE_DO[c]}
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
