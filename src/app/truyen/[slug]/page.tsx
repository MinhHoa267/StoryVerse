"use client";

// Trang Chi tiết truyện — dữ liệu mẫu (chưa có API /api/stories/:slug thật).
import Link from "next/link";
import { notFound, useParams } from "next/navigation";
import { useYeuCauDangNhap } from "@/lib/clientAuth";
import { SiteNavbar } from "../../_components/SiteNavbar";
import { timTheoSlug, chuCaiBia } from "@/lib/mockStories";

export default function TrangChiTietTruyen() {
  const { dangTai, nguoiDung, dangXuat, sanSang } = useYeuCauDangNhap();
  const params = useParams<{ slug: string }>();
  const truyen = timTheoSlug(params.slug);

  if (dangTai || !sanSang) return <div className="loading-screen">Đang tải…</div>;
  if (!truyen) return notFound();

  // Danh sách chương: dùng tiêu đề chương thật (cacChuong) nếu có, còn lại dùng nhãn "Chương N" giả lập
  const chuongMau = Array.from({ length: Math.min(10, truyen.soChuong) }, (_, i) => {
    const tieuDeThat = truyen.cacChuong?.[i]?.tieuDe;
    return tieuDeThat ? `Chương ${i + 1}: ${tieuDeThat}` : `Chương ${i + 1}`;
  });

  return (
    <div className="page">
      <SiteNavbar nguoiDung={nguoiDung!} active="truyen" onDangXuat={dangXuat} />
      <main className="container">
        <div className="detail-head">
          <div className="detail-cover" style={{ background: truyen.mauNen }}>
            {chuCaiBia(truyen.tieuDe)}
          </div>
          <div className="detail-info">
            <h1>{truyen.tieuDe}</h1>
            <p className="meta">
              Tác giả: {truyen.tacGia} · Trạng thái: {truyen.trangThai}
            </p>
            <div className="detail-tags">
              {truyen.theLoai.map((tl) => (
                <span className="tag-chip" key={tl}>
                  {tl}
                </span>
              ))}
            </div>
            <p className="meta">
              ★ {truyen.danhGia.toFixed(1)} ({truyen.soLuotDanhGia.toLocaleString("vi-VN")} đánh giá) · {truyen.luotXem}{" "}
              lượt xem · {truyen.soChuong} chương
            </p>
            <div className="detail-actions">
              <Link href={`/doc/${truyen.slug}`} className="btn btn--primary">
                ▶ Đọc tiếp · Chương 1
              </Link>
              <Link href={`/nghe/${truyen.slug}`} className="btn btn--outline">
                Nghe AI
              </Link>
              <button className="btn">♡ Yêu thích</button>
            </div>
            <p className="detail-summary-title">Giới thiệu</p>
            <p className="detail-summary">{truyen.gioiThieu}</p>
          </div>
        </div>

        <h2 className="section-title">Danh sách chương ({truyen.soChuong})</h2>
        <div className="chapter-list">
          {chuongMau.map((c, i) => (
            <div className="chapter-row" key={c}>
              <Link href={`/doc/${truyen.slug}?chuong=${i + 1}`} className="link" style={{ color: "var(--text)" }}>
                {c}
              </Link>
              <Link href={`/nghe/${truyen.slug}`} className="badge badge--purple">
                Nghe
              </Link>
            </div>
          ))}
        </div>

        <h2 className="section-title">Đánh giá &amp; bình luận</h2>
        <div className="post-card">
          <div className="post-card__head">
            <div className="avatar">H</div>
            <div>
              <strong>Hà My</strong>
              <div style={{ fontSize: 12, color: "var(--text-faint)" }}>★★★★★ · 1 ngày trước</div>
            </div>
          </div>
          <p className="post-card__body">Truyện hay, giọng đọc AI nghe rất tự nhiên. Mong ra chương mới nhanh!</p>
        </div>
      </main>
    </div>
  );
}
