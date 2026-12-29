"use client";

// Library page — "Yêu thích" and "Lịch sử đọc/nghe" now come from the real
// per-user favorites/reading_progress tables (feature #10), with working
// delete buttons (the old mock version had a "Xóa"/"Xóa tất cả" UI that was
// never wired to anything).
import Link from "next/link";
import { useEffect, useState } from "react";
import { FaStar } from "react-icons/fa";
import { FiChevronRight } from "react-icons/fi";
import { getToken, useRequireAuth } from "@/lib/clientAuth";
import MarqueeTitle from "../_components/MarqueeTitle";
import { SiteNavbar } from "../_components/SiteNavbar";
import { Spinner } from "../_components/Spinner";
import { StoryCover } from "../_components/StoryCover";
import { useAllStories } from "../_components/useAllStories";

function authHeaders(): HeadersInit {
  const token = getToken();
  return token ? { Authorization: `Bearer ${token}` } : {};
}

interface FavoriteItem {
  storySlug: string;
  createdAt: string;
}

interface HistoryItem {
  storySlug: string;
  kind: "read" | "listen";
  chapterNo: number;
  updatedAt: string;
}

function formatRelativeTime(iso: string): string {
  const diffMs = Date.now() - new Date(iso).getTime();
  const minutes = Math.floor(diffMs / 60000);
  if (minutes < 1) return "vừa xong";
  if (minutes < 60) return `${minutes} phút trước`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} giờ trước`;
  return `${Math.floor(hours / 24)} ngày trước`;
}

export default function LibraryPage() {
  const { loading, user, logout, ready } = useRequireAuth();
  const { stories } = useAllStories(); // Truyện mẫu + truyện thật Admin vừa thêm
  const findInAll = (slug: string) => stories.find((s) => s.slug === slug);
  const [tab, setTab] = useState<"favorites" | "history">("favorites");

  const [favorites, setFavorites] = useState<FavoriteItem[] | null>(null);
  const [history, setHistory] = useState<HistoryItem[] | null>(null);
  const [busyKey, setBusyKey] = useState<string | null>(null); // "favorite:<slug>" or "history:<slug>:<kind>" or "clear-all"

  const loadFavorites = async () => {
    const res = await fetch("/api/library/favorites", { headers: authHeaders() });
    if (res.ok) setFavorites((await res.json()).favorites);
  };
  const loadHistory = async () => {
    const res = await fetch("/api/library/history", { headers: authHeaders() });
    if (res.ok) setHistory((await res.json()).history);
  };

  useEffect(() => {
    if (!ready) return;
    loadFavorites();
    loadHistory();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready]);

  if (loading || !ready) return <div className="loading-screen">Đang tải…</div>;

  const removeFavorite = async (slug: string) => {
    setBusyKey(`favorite:${slug}`);
    try {
      await fetch(`/api/library/favorites/${encodeURIComponent(slug)}`, { method: "DELETE", headers: authHeaders() });
      setFavorites((prev) => prev?.filter((f) => f.storySlug !== slug) ?? null);
    } finally {
      setBusyKey(null);
    }
  };

  const removeHistoryItem = async (slug: string, kind: "read" | "listen") => {
    const key = `history:${slug}:${kind}`;
    setBusyKey(key);
    try {
      await fetch(`/api/library/history/${encodeURIComponent(slug)}?kind=${kind}`, {
        method: "DELETE",
        headers: authHeaders(),
      });
      setHistory((prev) => prev?.filter((h) => !(h.storySlug === slug && h.kind === kind)) ?? null);
    } finally {
      setBusyKey(null);
    }
  };

  const clearAllHistory = async () => {
    setBusyKey("clear-all");
    try {
      await fetch("/api/library/history", { method: "DELETE", headers: authHeaders() });
      setHistory([]);
    } finally {
      setBusyKey(null);
    }
  };

  const favoriteStories = (favorites ?? [])
    .map((f) => findInAll(f.storySlug))
    .filter((t): t is NonNullable<typeof t> => !!t);

  return (
    <div className="page">
      <SiteNavbar user={user!} active="library" onLogout={logout} />
      <main className="container">
        <div className="chip-tabs">
          <button className={`chip-tab ${tab === "favorites" ? "active" : ""}`} onClick={() => setTab("favorites")}>
            Yêu thích ({favorites?.length ?? 0})
          </button>
          <button className={`chip-tab ${tab === "history" ? "active" : ""}`} onClick={() => setTab("history")}>
            Lịch sử đọc / nghe
          </button>
        </div>

        {tab === "favorites" ? (
          <>
            <h2 className="section-title">Truyện yêu thích</h2>
            {favorites === null && <p style={{ color: "var(--text-muted)" }}>Đang tải…</p>}
            {favorites?.length === 0 && (
              <p style={{ color: "var(--text-muted)" }}>
                Bạn chưa yêu thích truyện nào. Vào trang chi tiết truyện và bấm nút Yêu thích để lưu vào đây.
              </p>
            )}
            <div className="story-grid">
              {favoriteStories.map((t) => (
                <div key={t.slug} className="story-card">
                  <Link href={`/stories/${t.slug}`} style={{ textDecoration: "none", color: "inherit" }}>
                    <StoryCover slug={t.slug} title={t.title} coverColor={t.coverColor} coverUrl={t.coverUrl} className="story-card__cover">
                      {t.firstChapterContent && <span className="badge badge--primary story-card__ai-tag">Nghe AI</span>}
                    </StoryCover>
                    <div className="story-card__body">
                      <h3 className="story-card__title">
                        <MarqueeTitle text={t.title} />
                      </h3>
                      {/* User-requested: dòng tác giả/thể loại cũng chạy marquee
                          khi quá dài, để các thẻ truyện luôn cao bằng nhau. */}
                      <p className="story-card__author">
                        <MarqueeTitle text={`${t.author} · ${t.genres[0]}`} />
                      </p>
                      <p className="story-card__rating">
                        <FaStar aria-hidden="true" /> {t.rating.toFixed(1)} · {t.chapterCount} chương
                      </p>
                    </div>
                  </Link>
                  <button
                    className="btn btn--sm"
                    style={{ margin: "0 12px 12px" }}
                    onClick={() => removeFavorite(t.slug)}
                    disabled={busyKey === `favorite:${t.slug}`}
                  >
                    {busyKey === `favorite:${t.slug}` ? <Spinner /> : "Bỏ yêu thích"}
                  </button>
                </div>
              ))}
            </div>
          </>
        ) : (
          <>
            <h2 className="section-title">
              Lịch sử đọc / nghe
              <button
                className="link"
                style={{ fontSize: 13.5 }}
                onClick={clearAllHistory}
                disabled={busyKey === "clear-all" || (history?.length ?? 0) === 0}
              >
                {busyKey === "clear-all" ? <Spinner /> : <>Xóa tất cả <FiChevronRight aria-hidden="true" /></>}
              </button>
            </h2>
            {history === null && <p style={{ color: "var(--text-muted)" }}>Đang tải…</p>}
            {history?.length === 0 && <p style={{ color: "var(--text-muted)" }}>Chưa có lịch sử đọc/nghe nào.</p>}
            {(history ?? []).map((h) => {
              const t = findInAll(h.storySlug);
              if (!t) return null;
              const key = `history:${h.storySlug}:${h.kind}`;
              return (
                <div className="history-row" key={key}>
                  <div className="history-row__left">
                    <StoryCover slug={t.slug} title={t.title} coverColor={t.coverColor} coverUrl={t.coverUrl} className="history-row__cover" />
                    <div>
                      <div className="history-row__title">{t.title}</div>
                      <div className="history-row__meta">
                        Chương {h.chapterNo} · {h.kind === "listen" ? "Nghe" : "Đọc"} · {formatRelativeTime(h.updatedAt)}
                      </div>
                    </div>
                  </div>
                  <div style={{ display: "flex", gap: 8 }}>
                    <Link
                      href={`/${h.kind === "listen" ? "listen" : "read"}/${t.slug}?chapter=${h.chapterNo}`}
                      className="btn btn--sm btn--primary"
                    >
                      {h.kind === "listen" ? "Nghe tiếp" : "Đọc tiếp"}
                    </Link>
                    <button className="btn btn--sm" onClick={() => removeHistoryItem(h.storySlug, h.kind)} disabled={busyKey === key}>
                      {busyKey === key ? <Spinner /> : "Xóa"}
                    </button>
                  </div>
                </div>
              );
            })}
          </>
        )}
      </main>
    </div>
  );
}
