"use client";

// Trang Danh sách truyện — lọc/tìm kiếm chạy thật trên dữ liệu mẫu (chưa có API /api/stories thật).
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useMemo, useState } from "react";
import { useYeuCauDangNhap } from "@/lib/clientAuth";
import { SiteNavbar } from "../_components/SiteNavbar";
import { DANH_SACH_TRUYEN, chuCaiBia } from "@/lib/mockStories";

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
  const { dangTai, nguoiDung, dangXuat, sanSang } = useYeuCauDangNhap();
  const searchParams = useSearchParams();
  const [tuKhoa, setTuKhoa] = useState("");
  const [theLoai, setTheLoai] = useState(searchParams.get("the-loai") ?? "Tất cả");
  const [sapXep, setSapXep] = useState<(typeof SAP_XEP)[number]>("Mới nhất");

  const dsTheLoai = useMemo(() => {
    const s = new Set<string>();
    DANH_SACH_TRUYEN.forEach((t) => t.theLoai.forEach((tl) => s.add(tl)));
    return ["Tất cả", ...Array.from(s)];
  }, []);

  const ketQua = useMemo(() => {
    let ds = DANH_SACH_TRUYEN.filter((t) => {
      const khopTuKhoa =
        !tuKhoa.trim() ||
        t.tieuDe.toLowerCase().includes(tuKhoa.toLowerCase()) ||
        t.tacGia.toLowerCase().includes(tuKhoa.toLowerCase());
      const khopTheLoai = theLoai === "Tất cả" || t.theLoai.includes(theLoai);
      return khopTuKhoa && khopTheLoai;
    });
    if (sapXep === "Phổ biến") ds = [...ds].sort((a, b) => parseFloat(b.luotXem) - parseFloat(a.luotXem));
    if (sapXep === "Đánh giá") ds = [...ds].sort((a, b) => b.danhGia - a.danhGia);
    return ds;
  }, [tuKhoa, theLoai, sapXep]);

  if (dangTai || !sanSang) return <div className="loading-screen">Đang tải…</div>;

  return (
    <div className="page">
      <SiteNavbar nguoiDung={nguoiDung!} active="truyen" onDangXuat={dangXuat} />
      <main className="container">
        <h1 className="section-title">Danh sách truyện</h1>

        <div className="filter-bar">
          <input
            placeholder="🔍 Tìm theo tên truyện, tác giả…"
            value={tuKhoa}
            onChange={(e) => setTuKhoa(e.target.value)}
            style={{ flex: 1, minWidth: 220 }}
          />
          <select value={theLoai} onChange={(e) => setTheLoai(e.target.value)}>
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
            Hiển thị {ketQua.length} / {DANH_SACH_TRUYEN.length} truyện
          </span>
        </div>

        <div className="story-grid">
          {ketQua.map((truyen) => (
            <article className="story-card" key={truyen.slug}>
              <div className="story-card__cover" style={{ background: truyen.mauNen }}>
                {truyen.noiDungChuongDau && <span className="badge badge--primary story-card__ai-tag">Nghe AI</span>}
                {chuCaiBia(truyen.tieuDe)}
              </div>
              <div className="story-card__body">
                <h3 className="story-card__title">{truyen.tieuDe}</h3>
                <p className="story-card__author">
                  {truyen.tacGia} · {truyen.theLoai.join(", ")}
                </p>
                <p className="story-card__rating">
                  ★ {truyen.danhGia.toFixed(1)} · {truyen.soChuong} chương
                </p>
                <div className="story-card__actions">
                  <Link href={`/truyen/${truyen.slug}`} className="btn btn--sm btn--primary">
                    Xem truyện
                  </Link>
                </div>
              </div>
            </article>
          ))}
          {ketQua.length === 0 && <p style={{ color: "var(--text-muted)" }}>Không tìm thấy truyện phù hợp.</p>}
        </div>
      </main>
    </div>
  );
}
