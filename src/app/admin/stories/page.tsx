"use client";

// Quản lý truyện — giao diện tĩnh theo thiết kế Figma (chưa có API /api/admin/stories thật).
import { useState } from "react";
import { useRequireAuth } from "@/lib/clientAuth";
import { AdminShell } from "../../_components/AdminShell";
import { StoryCover } from "../../_components/StoryCover";
import { STORY_LIST } from "@/lib/mockStories";

const STATUS_BADGE: Record<string, "primary" | "success" | "warning"> = {
  "Đang ra": "primary",
  "Hoàn thành": "success",
  "Tạm ngưng": "warning",
};

export default function AdminStoriesPage() {
  const { loading, user, logout, ready } = useRequireAuth(true);
  const [q, setQ] = useState("");

  if (loading || !ready) return <div className="loading-screen">Đang tải…</div>;
  const items = STORY_LIST.filter((t) => t.title.toLowerCase().includes(q.toLowerCase()));

  return (
    <AdminShell active="stories" title="Quản lý truyện" user={user!} onLogout={logout}>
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
            {items.map((t) => (
              <tr key={t.slug}>
                <td>
                  <StoryCover
                    slug={t.slug}
                    title={t.title}
                    coverColor={t.coverColor}
                    style={{ width: 32, height: 32, borderRadius: 8, color: "#fff", display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 800 }}
                  />
                </td>
                <td>{t.title}</td>
                <td>{t.author}</td>
                <td>{t.genres.join(", ")}</td>
                <td>{t.chapterCount}</td>
                <td><span className={`badge badge--${STATUS_BADGE[t.status]}`}>{t.status}</span></td>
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
