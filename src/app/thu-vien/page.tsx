"use client";

// Library page — "Yêu thích" and "Lịch sử đọc/nghe" now come from the real
// per-user favorites/reading_progress tables (feature #10), with working
// delete buttons (the old mock version had a "Xóa"/"Xóa tất cả" UI that was
// never wired to anything).
import Link from "next/link";
import { useEffect, useState } from "react";
import { layToken, useYeuCauDangNhap } from "@/lib/clientAuth";
import { SiteNavbar } from "../_components/SiteNavbar";
import { Spinner } from "../_components/Spinner";
import { DANH_SACH_TRUYEN, timTheoSlug, chuCaiBia } from "@/lib/mockStories";

function authHeaders(): HeadersInit {
  const token = layToken();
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

export default function TrangThuVien() {
  const { dangTai, nguoiDung, dangXuat, sanSang } = useYeuCauDangNhap();
  const [tab, setTab] = useState<"yeu-thich" | "lich-su">("yeu-thich");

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
    if (!sanSang) return;
    loadFavorites();
    loadHistory();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sanSang]);

  if (dangTai || !sanSang) return <div className="loading-screen">Đang tải…</div>;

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
    .map((f) => timTheoSlug(f.storySlug))
    .filter((t): t is NonNullable<typeof t> => !!t);

  return (
    <div className="page">
      <SiteNavbar nguoiDung={nguoiDung!} active="thu-vien" onDangXuat={dangXuat} />
      <main className="container">
        <h1 className="section-title">Thư viện của tôi</h1>

        <div className="chip-tabs">
          <button className={`chip-tab ${tab === "yeu-thich" ? "active" : ""}`} onClick={() => setTab("yeu-thich")}>
            Yêu thích ({favorites?.length ?? 0})
          </button>
          <button className={`chip-tab ${tab === "lich-su" ? "active" : ""}`} onClick={() => setTab("lich-su")}>
            Lịch sử đọc / nghe
          </button>
        </div>

        {tab === "yeu-thich" ? (
          <>
            <h2 className="section-title">Truyện yêu thích</h2>
            {favorites === null && <p style={{ color: "var(--text-muted)" }}>Đang tải…</p>}
            {favorites?.length === 0 && (
              <p style={{ color: "var(--text-muted)" }}>
                Bạn chưa yêu thích truyện nào. Vào trang chi tiết truyện và bấm “♡ Yêu thích” để lưu vào đây.
              </p>
            )}
            <div className="story-grid">
              {favoriteStories.map((t) => (
                <div key={t.slug} className="story-card">
                  <Link href={`/truyen/${t.slug}`} style={{ textDecoration: "none", color: "inherit" }}>
                    <div className="story-card__cover" style={{ background: t.mauNen }}>
                      {t.noiDungChuongDau && <span className="badge badge--primary story-card__ai-tag">Nghe AI</span>}
                      {chuCaiBia(t.tieuDe)}
                    </div>
                    <div className="story-card__body">
                      <h3 className="story-card__title">{t.tieuDe}</h3>
                      <p className="story-card__author">
                        {t.tacGia} · {t.theLoai[0]}
                      </p>
                      <p className="story-card__rating">★ {t.danhGia.toFixed(1)} · {t.soChuong} chương</p>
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
                {busyKey === "clear-all" ? <Spinner /> : "Xóa tất cả ›"}
              </button>
            </h2>
            {history === null && <p style={{ color: "var(--text-muted)" }}>Đang tải…</p>}
            {history?.length === 0 && <p style={{ color: "var(--text-muted)" }}>Chưa có lịch sử đọc/nghe nào.</p>}
            {(history ?? []).map((h) => {
              const t = DANH_SACH_TRUYEN.find((x) => x.slug === h.storySlug);
              if (!t) return null;
              const key = `history:${h.storySlug}:${h.kind}`;
              return (
                <div className="history-row" key={key}>
                  <div className="history-row__left">
                    <div className="history-row__cover" style={{ background: t.mauNen }}>
                      {chuCaiBia(t.tieuDe)}
                    </div>
                    <div>
                      <div className="history-row__title">{t.tieuDe}</div>
                      <div className="history-row__meta">
                        Chương {h.chapterNo} · {h.kind === "listen" ? "Nghe" : "Đọc"} · {formatRelativeTime(h.updatedAt)}
                      </div>
                    </div>
                  </div>
                  <div style={{ display: "flex", gap: 8 }}>
                    <Link
                      href={`/${h.kind === "listen" ? "nghe" : "doc"}/${t.slug}?chuong=${h.chapterNo}`}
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
