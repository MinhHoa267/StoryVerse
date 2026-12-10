"use client";

// Trang Thể loại — nhóm truyện mẫu theo thể loại, bấm vào 1 thể loại sẽ lọc ở trang Danh sách truyện.
import Link from "next/link";
import { useMemo } from "react";
import { useYeuCauDangNhap } from "@/lib/clientAuth";
import { SiteNavbar } from "../_components/SiteNavbar";
import { DANH_SACH_TRUYEN } from "@/lib/mockStories";

const MAU_THE_LOAI: Record<string, string> = {
  "Kiếm hiệp": "#a5b4fc",
  "Ngôn tình": "#fca5a5",
  "Viễn tưởng": "#86efac",
  "Huyền huyễn": "#fde047",
  "Trinh thám": "#93c5fd",
  "Học đường": "#f9a8d4",
  "Kinh dị": "#5eead4",
};

export default function TrangTheLoai() {
  const { dangTai, nguoiDung, dangXuat, sanSang } = useYeuCauDangNhap();

  const dsTheLoai = useMemo(() => {
    const dem = new Map<string, number>();
    DANH_SACH_TRUYEN.forEach((t) => t.theLoai.forEach((tl) => dem.set(tl, (dem.get(tl) ?? 0) + 1)));
    return Array.from(dem.entries());
  }, []);

  if (dangTai || !sanSang) return <div className="loading-screen">Đang tải…</div>;

  return (
    <div className="page">
      <SiteNavbar nguoiDung={nguoiDung!} active="the-loai" onDangXuat={dangXuat} />
      <main className="container">
        <h1 className="section-title">Thể loại</h1>
        <div className="story-grid">
          {dsTheLoai.map(([tl, soLuong]) => (
            <Link
              key={tl}
              href={`/truyen?the-loai=${encodeURIComponent(tl)}`}
              className="story-card"
              style={{ textDecoration: "none" }}
            >
              <div
                className="story-card__cover"
                style={{ background: MAU_THE_LOAI[tl] ?? "var(--primary-light)", fontSize: 22 }}
              >
                {tl}
              </div>
              <div className="story-card__body">
                <p className="story-card__author" style={{ margin: 0 }}>
                  {soLuong} truyện
                </p>
              </div>
            </Link>
          ))}
        </div>
      </main>
    </div>
  );
}
