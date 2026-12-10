"use client";

// Trang Thư viện của tôi — "Yêu thích" lấy từ dữ liệu mẫu; "Lịch sử đọc/nghe" giả lập
// (chưa có API /api/library thật để lưu lượt yêu thích / lịch sử của từng user).
import Link from "next/link";
import { useState } from "react";
import { useYeuCauDangNhap } from "@/lib/clientAuth";
import { SiteNavbar } from "../_components/SiteNavbar";
import { DANH_SACH_TRUYEN, chuCaiBia } from "@/lib/mockStories";

const LICH_SU = [
  { slug: "thien-ha-de-nhat-kiem", chuong: 12, loai: "Đọc", khi: "2 giờ trước" },
  { slug: "rong-thuc-giac", chuong: 13, loai: "Nghe", khi: "3 giờ trước" },
  { slug: "tinh-yeu-o-tang-13", chuong: 4, loai: "Đọc", khi: "1 ngày trước" },
];

export default function TrangThuVien() {
  const { dangTai, nguoiDung, dangXuat, sanSang } = useYeuCauDangNhap();
  const [tab, setTab] = useState<"yeu-thich" | "lich-su">("yeu-thich");
  const yeuThich = DANH_SACH_TRUYEN.slice(0, 5);

  if (dangTai || !sanSang) return <div className="loading-screen">Đang tải…</div>;

  return (
    <div className="page">
      <SiteNavbar nguoiDung={nguoiDung!} active="thu-vien" onDangXuat={dangXuat} />
      <main className="container">
        <h1 className="section-title">Thư viện của tôi</h1>

        <div className="chip-tabs">
          <button className={`chip-tab ${tab === "yeu-thich" ? "active" : ""}`} onClick={() => setTab("yeu-thich")}>
            Yêu thích ({yeuThich.length})
          </button>
          <button className={`chip-tab ${tab === "lich-su" ? "active" : ""}`} onClick={() => setTab("lich-su")}>
            Lịch sử đọc / nghe
          </button>
        </div>

        {tab === "yeu-thich" ? (
          <>
            <h2 className="section-title">Truyện yêu thích</h2>
            <div className="story-grid">
              {yeuThich.map((t) => (
                <Link key={t.slug} href={`/truyen/${t.slug}`} className="story-card" style={{ textDecoration: "none" }}>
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
              ))}
            </div>
          </>
        ) : (
          <>
            <h2 className="section-title">
              Lịch sử đọc / nghe
              <span className="link" style={{ fontSize: 13.5 }}>Xóa tất cả ›</span>
            </h2>
            {LICH_SU.map((ls, i) => {
              const t = DANH_SACH_TRUYEN.find((x) => x.slug === ls.slug)!;
              return (
                <div className="history-row" key={i}>
                  <div className="history-row__left">
                    <div className="history-row__cover" style={{ background: t.mauNen }}>
                      {chuCaiBia(t.tieuDe)}
                    </div>
                    <div>
                      <div className="history-row__title">{t.tieuDe}</div>
                      <div className="history-row__meta">
                        Chương {ls.chuong} · {ls.loai} · {ls.khi}
                      </div>
                    </div>
                  </div>
                  <div style={{ display: "flex", gap: 8 }}>
                    <Link href={`/${ls.loai === "Nghe" ? "nghe" : "doc"}/${t.slug}`} className="btn btn--sm btn--primary">
                      {ls.loai === "Nghe" ? "Nghe tiếp" : "Đọc tiếp"}
                    </Link>
                    <button className="btn btn--sm">Xóa</button>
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
