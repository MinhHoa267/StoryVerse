"use client";

// Trang Danh sách truyện — lọc/tìm kiếm chạy thật trên dữ liệu mẫu (chưa có API /api/stories thật).
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useMemo, useState } from "react";
import { useRequireAuth } from "@/lib/clientAuth";
import { SiteNavbar } from "../_components/SiteNavbar";
import { STORY_LIST, getCoverInitial } from "@/lib/mockStories";

const SAP_XEP = ["Mới nhất", "Phổ biến", "Đánh giá"] as const;

// useSearchParams() bắt buộc phải nằm trong <Suspense> khi build production (Next.js 16)
export default function TrangDanhSachTruyenWrapper() {
  return (
    <Suspense fallback={<div className="loading-screen">Đang tải…</div>}>
      <TrangDanhSachTruyen />
    </Suspense>
  );
}

function TrangDanhSachTruyen() {
  const { loading, user, logout, ready } = useRequireAuth();
  const searchParams = useSearchParams();
  const [tuKhoa, setTuKhoa] = useState("");
  const [genres, setTheLoai] = useState(searchParams.get("genres") ?? "Tất cả");
  const [sapXep, setSapXep] = useState<(typeof SAP_XEP)[number]>("Mới nhất");

  const dsTheLoai = useMemo(() => {
    const s = new Set<string>();
    STORY_LIST.forEach((t) => t.genres.forEach((tl) => s.add(tl)));
    return ["Tất cả", ...Array.from(s)];
  }, []);

  const txResult = useMemo(() => {
    let ds = STORY_LIST.filter((t) => {
      const khopTuKhoa =
        !tuKhoa.trim() ||
        t.title.toLowerCase().includes(tuKhoa.toLowerCase()) ||
        t.author.toLowerCase().includes(tuKhoa.toLowerCase());
      const khopTheLoai = genres === "Tất cả" || t.genres.includes(genres);
      return khopTuKhoa && khopTheLoai;
    });
    if (sapXep === "Phổ biến") ds = [...ds].sort((a, b) => parseFloat(b.views) - parseFloat(a.views));
    if (sapXep === "Đánh giá") ds = [...ds].sort((a, b) => b.rating - a.rating);
    return ds;
  }, [tuKhoa, genres, sapXep]);

  if (loading || !ready) return <div className="loading-screen">Đang tải…</div>;

  return (
    <div className="page">
      <SiteNavbar user={user!} active="stories" onDangXuat={logout} />
      <main className="container">
        <h1 className="section-title">Danh sách truyện</h1>

        <div className="filter-bar">
          <input
            placeholder="🔍 Tìm theo tên truyện, tác giả…"
            value={tuKhoa}
            onChange={(e) => setTuKhoa(e.target.value)}
            style={{ flex: 1, minWidth: 220 }}
          />
          <select value={genres} onChange={(e) => setTheLoai(e.target.value)}>
            {dsTheLoai.map((tl) => (
              <option key={tl} value={tl}>
                Thể loại: {tl}
              </option>
            ))}
          </select>
          <select disabled title="Chưa có dữ liệu trạng thái thật">
            <option>Trạng thái: Tất cả</option>
          </select>
          <select disabled title="Chưa có module upload nên chưa phân biệt được">
            <option>Hình thức: Đọc / Nghe</option>
          </select>
        </div>

        <div className="chip-tabs">
          {SAP_XEP.map((s) => (
            <button key={s} className={`chip-tab ${sapXep === s ? "active" : ""}`} onClick={() => setSapXep(s)}>
              {s}
            </button>
          ))}
          <span style={{ marginLeft: "auto", alignSelf: "center", fontSize: 13, color: "var(--text-muted)" }}>
            Hiển thị {txResult.length} / {STORY_LIST.length} truyện
          </span>
        </div>

        <div className="story-grid">
          {txResult.map((truyen) => (
            <article className="story-card" key={truyen.slug}>
              <div className="story-card__cover" style={{ background: truyen.coverColor }}>
                {truyen.firstChapterContent && <span className="badge badge--primary story-card__ai-tag">Nghe AI</span>}
                {getCoverInitial(truyen.title)}
              </div>
              <div className="story-card__body">
                <h3 className="story-card__title">{truyen.title}</h3>
                <p className="story-card__author">
                  {truyen.author} · {truyen.genres.join(", ")}
                </p>
                <p className="story-card__rating">
                  ★ {truyen.rating.toFixed(1)} · {truyen.chapterCount} chương
                </p>
                <div className="story-card__actions">
                  <Link href={`/stories/${truyen.slug}`} className="btn btn--sm btn--primary">
                    Xem truyện
                  </Link>
                </div>
              </div>
            </article>
          ))}
          {txResult.length === 0 && <p style={{ color: "var(--text-muted)" }}>Không tìm thấy truyện phù hợp.</p>}
        </div>
      </main>
    </div>
  );
}
