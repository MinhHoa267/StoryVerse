"use client";

// Quản lý truyện — giao diện tĩnh theo thiết kế Figma (chưa có API /api/admin/stories thật).
import { useState } from "react";
import { useYeuCauDangNhap } from "@/lib/clientAuth";
import { AdminShell } from "../../_components/AdminShell";
import { DANH_SACH_TRUYEN, chuCaiBia } from "@/lib/mockStories";

const MAU_TRANG_THAI: Record<string, "primary" | "success" | "warning"> = {
  "Đang ra": "primary",
  "Hoàn thành": "success",
  "Tạm ngưng": "warning",
};

export default function TrangAdminTruyen() {
  const { dangTai, nguoiDung, dangXuat, sanSang } = useYeuCauDangNhap(true);
  const [q, setQ] = useState("");

  if (dangTai || !sanSang) return <div className="loading-screen">Đang tải…</div>;
  const ds = DANH_SACH_TRUYEN.filter((t) => t.tieuDe.toLowerCase().includes(q.toLowerCase()));

  return (
    <AdminShell active="truyen" title="Quản lý truyện" nguoiDung={nguoiDung!} onDangXuat={dangXuat}>
      <div className="table-toolbar">
        <div className="table-toolbar__filters">
          <input placeholder="🔍 Tìm tên truyện, tác giả…" value={q} onChange={(e) => setQ(e.target.value)} style={{ minWidth: 220 }} />
          <select><option>Thể loại: Tất cả</option></select>
          <select><option>Trạng thái: Tất cả</option></select>
        </div>
        <button className="btn btn--primary">+ Thêm truyện</button>
      </div>

      <div className="table-card">
        <table className="data-table">
          <thead>
            <tr><th>Ảnh</th><th>Tên truyện</th><th>Tác giả</th><th>Thể loại</th><th>Chương</th><th>Trạng thái</th><th>Thao tác</th></tr>
          </thead>
          <tbody>
            {ds.map((t) => (
              <tr key={t.slug}>
                <td><div style={{ width: 32, height: 32, borderRadius: 8, background: t.mauNen, color: "#fff", display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 800 }}>{chuCaiBia(t.tieuDe)}</div></td>
                <td>{t.tieuDe}</td>
                <td>{t.tacGia}</td>
                <td>{t.theLoai.join(", ")}</td>
                <td>{t.soChuong}</td>
                <td><span className={`badge badge--${MAU_TRANG_THAI[t.trangThai]}`}>{t.trangThai}</span></td>
                <td>
                  <button className="link" style={{ background: "none", border: "none", cursor: "pointer", marginRight: 8 }}>Sửa</button>
                  <button className="link" style={{ background: "none", border: "none", cursor: "pointer", marginRight: 8 }}>Ẩn</button>
                  <button className="link" style={{ background: "none", border: "none", cursor: "pointer", color: "var(--danger-text)" }}>Xóa</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </AdminShell>
  );
}
