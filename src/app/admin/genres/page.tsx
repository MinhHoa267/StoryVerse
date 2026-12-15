"use client";

// Quản lý thể loại — giao diện tĩnh (chưa có API /api/admin/categories thật).
import { useRequireAuth } from "@/lib/clientAuth";
import { AdminShell } from "../../_components/AdminShell";
import { STORY_LIST } from "@/lib/mockStories";

export default function AdminGenresPage() {
  const { loading, user, logout, ready } = useRequireAuth(true);
  if (loading || !ready) return <div className="loading-screen">Đang tải…</div>;

  const counts = new Map<string, number>();
  STORY_LIST.forEach((t) => t.genres.forEach((g) => counts.set(g, (counts.get(g) ?? 0) + 1)));

  return (
    <AdminShell active="genres" title="Quản lý thể loại" user={user!} onLogout={logout}>
      <div className="table-toolbar">
        <div className="table-toolbar__filters">
          <input placeholder="🔍 Tìm thể loại…" style={{ minWidth: 220 }} />
        </div>
        <button className="btn btn--primary">+ Thêm thể loại</button>
      </div>

      <div className="table-card">
        <table className="data-table">
          <thead><tr><th>Tên thể loại</th><th>Số truyện</th><th>Ngày tạo</th><th>Thao tác</th></tr></thead>
          <tbody>
            {Array.from(counts.entries()).map(([g, count]) => (
              <tr key={g}>
                <td>{g}</td>
                <td>{count}</td>
                <td>1/09/2026</td>
                <td>
                  <button className="link" style={{ background: "none", border: "none", cursor: "pointer", marginRight: 8 }}>Sửa</button>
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
