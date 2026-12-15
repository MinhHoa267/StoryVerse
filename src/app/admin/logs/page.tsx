"use client";

// Nhật ký Admin — giao diện tĩnh theo thiết kế Figma (chưa có API /api/admin/logs thật).
import { useRequireAuth } from "@/lib/clientAuth";
import { AdminShell } from "../../_components/AdminShell";

const SAMPLE_LOGS = [
  { time: "2026-10-20 09:10", admin: "admin", action: "Duyệt bài", target: "Post #210", reason: "Đúng quy tắc" },
  { time: "2026-10-21 09:11", admin: "mod.linh", action: "Khóa tài khoản", target: "User @spam01", reason: "Vi phạm QT-01" },
  { time: "2026-10-22 09:12", admin: "admin", action: "Sửa quy tắc", target: "QT-03", reason: "Cập nhật mức xử lý" },
  { time: "2026-10-23 09:13", admin: "mod.linh", action: "Xóa bình luận", target: "Cmt #877", reason: "Spam" },
  { time: "2026-10-24 09:14", admin: "admin", action: "Duyệt bài", target: "Post #211", reason: "Đúng quy tắc" },
];

export default function AdminLogsPage() {
  const { loading, user, logout, ready } = useRequireAuth(true);
  if (loading || !ready) return <div className="loading-screen">Đang tải…</div>;

  return (
    <AdminShell active="logs" title="Nhật ký Admin" user={user!} onLogout={logout}>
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
            {SAMPLE_LOGS.map((l, i) => (
              <tr key={i}>
                <td>{l.time}</td>
                <td>{l.admin}</td>
                <td>{l.action}</td>
                <td>{l.target}</td>
                <td>{l.reason}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </AdminShell>
  );
}
