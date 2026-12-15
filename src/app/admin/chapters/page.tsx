"use client";

// Quản lý chương — giao diện tĩnh theo thiết kế Figma (chưa có API /api/admin/chapters thật).
import { useRequireAuth } from "@/lib/clientAuth";
import { AdminShell } from "../../_components/AdminShell";

const SAMPLE_CHAPTERS = [
  { number: 1, title: "Khởi đầu của kiếm khách", isPublic: true, audio: "Sẵn sàng" },
  { number: 2, title: "Ngôi làng bên sườn núi", isPublic: true, audio: "Sẵn sàng" },
  { number: 3, title: "Thanh kiếm gỉ sét", isPublic: true, audio: "Sẵn sàng" },
  { number: 4, title: "Cuộc gặp gỡ định mệnh", isPublic: true, audio: "Sẵn sàng" },
  { number: 5, title: "Bí mật trong thư phòng", isPublic: true, audio: "Cần tạo lại" },
  { number: 6, title: "Đêm trăng huyết", isPublic: true, audio: "Sẵn sàng" },
  { number: 7, title: "Người lạ trên đường", isPublic: true, audio: "Sẵn sàng" },
  { number: 8, title: "Hội nghị võ lâm", isPublic: true, audio: "Sẵn sàng" },
  { number: 9, title: "Phản bội", isPublic: false, audio: "Cần tạo lại" },
  { number: 10, title: "Đêm trước cuộc chiến", isPublic: false, audio: "Sẵn sàng" },
];

export default function AdminChaptersPage() {
  const { loading, user, logout, ready } = useRequireAuth(true);
  if (loading || !ready) return <div className="loading-screen">Đang tải…</div>;

  return (
    <AdminShell active="chapter" title="Quản lý chương" user={user!} onLogout={logout}>
      <div className="table-toolbar">
        <div className="table-toolbar__filters">
          <input placeholder="🔍 Tìm chương…" style={{ minWidth: 220 }} />
          <select><option>Truyện: Thiên Hạ Đệ Nhất Kiếm</option></select>
        </div>
        <button className="btn btn--primary">+ Thêm chương</button>
      </div>

      <div className="table-card">
        <table className="data-table">
          <thead><tr><th>Số</th><th>Tiêu đề chương</th><th>Trạng thái</th><th>Audio</th><th>Cập nhật</th><th>Thao tác</th></tr></thead>
          <tbody>
            {SAMPLE_CHAPTERS.map((c) => (
              <tr key={c.number}>
                <td>{c.number}</td>
                <td>{c.title}</td>
                <td><span className={`badge ${c.isPublic ? "badge--success" : "badge--gray"}`}>{c.isPublic ? "Công khai" : "Ẩn"}</span></td>
                <td><span className={`badge ${c.audio === "Sẵn sàng" ? "badge--success" : "badge--warning"}`}>{c.audio}</span></td>
                <td>{c.number}/10/2026</td>
                <td>
                  <button className="link" style={{ background: "none", border: "none", cursor: "pointer", marginRight: 8 }}>Sửa</button>
                  <button className="link" style={{ background: "none", border: "none", cursor: "pointer" }}>Đổi thứ tự</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </AdminShell>
  );
}
