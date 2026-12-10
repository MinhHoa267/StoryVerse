"use client";

// Nhật ký Admin — giao diện tĩnh theo thiết kế Figma (chưa có API /api/admin/logs thật).
import { useYeuCauDangNhap } from "@/lib/clientAuth";
import { AdminShell } from "../../_components/AdminShell";

const LOG_MAU = [
  { thoiGian: "2026-10-20 09:10", admin: "admin", hanhDong: "Duyệt bài", doiTuong: "Post #210", lyDo: "Đúng quy tắc" },
  { thoiGian: "2026-10-21 09:11", admin: "mod.linh", hanhDong: "Khóa tài khoản", doiTuong: "User @spam01", lyDo: "Vi phạm QT-01" },
  { thoiGian: "2026-10-22 09:12", admin: "admin", hanhDong: "Sửa quy tắc", doiTuong: "QT-03", lyDo: "Cập nhật mức xử lý" },
  { thoiGian: "2026-10-23 09:13", admin: "mod.linh", hanhDong: "Xóa bình luận", doiTuong: "Cmt #877", lyDo: "Spam" },
  { thoiGian: "2026-10-24 09:14", admin: "admin", hanhDong: "Duyệt bài", doiTuong: "Post #211", lyDo: "Đúng quy tắc" },
];

export default function TrangNhatKyAdmin() {
  const { dangTai, nguoiDung, dangXuat, sanSang } = useYeuCauDangNhap(true);
  if (dangTai || !sanSang) return <div className="loading-screen">Đang tải…</div>;

  return (
    <AdminShell active="nhat-ky" title="Nhật ký Admin" nguoiDung={nguoiDung!} onDangXuat={dangXuat}>
      <div className="table-toolbar">
        <div className="table-toolbar__filters">
          <input placeholder="🔍 Tìm theo admin, hành động…" style={{ minWidth: 220 }} />
          <select><option>Hành động</option></select>
          <select><option>Thời gian</option></select>
        </div>
        <button className="btn btn--primary">Xuất log</button>
      </div>

      <div className="table-card">
        <table className="data-table">
          <thead><tr><th>Thời gian</th><th>Admin</th><th>Hành động</th><th>Đối tượng</th><th>Lý do</th></tr></thead>
          <tbody>
            {LOG_MAU.map((l, i) => (
              <tr key={i}>
                <td>{l.thoiGian}</td>
                <td>{l.admin}</td>
                <td>{l.hanhDong}</td>
                <td>{l.doiTuong}</td>
                <td>{l.lyDo}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </AdminShell>
  );
}
