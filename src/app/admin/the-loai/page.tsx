"use client";

// Quản lý thể loại — giao diện tĩnh (chưa có API /api/admin/categories thật).
import { useRequireAuth } from "@/lib/clientAuth";
import { AdminShell } from "../../_components/AdminShell";
import { STORY_LIST } from "@/lib/mockStories";

export default function TrangAdminTheLoai() {
  const { loading, user, logout, ready } = useRequireAuth(true);
  if (loading || !ready) return <div className="loading-screen">Đang tải…</div>;

  const dem = new Map<string, number>();
  STORY_LIST.forEach((t) => t.genres.forEach((tl) => dem.set(tl, (dem.get(tl) ?? 0) + 1)));

  return (
    <AdminShell active="the-loai" title="Quản lý thể loại" user={user!} onDangXuat={logout}>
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
            {Array.from(dem.entries()).map(([tl, so]) => (
              <tr key={tl}>
                <td>{tl}</td>
                <td>{so}</td>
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
