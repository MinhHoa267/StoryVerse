"use client";

// Quản lý truyện — bảng gồm truyện mẫu tĩnh (STORY_LIST) GHÉP với truyện thật
// do Admin tự thêm qua "+ Thêm truyện" (bảng "stories" trong Postgres, xem
// src/controllers/storyController.ts). Chỉ truyện thật (có `id`) mới xóa được
// qua API — truyện mẫu chỉ để demo giao diện, chưa có API xóa tương ứng.
import Link from "next/link";
import { useEffect, useState } from "react";
import { getToken, useRequireAuth } from "@/lib/clientAuth";
import { AdminShell } from "../../_components/AdminShell";
import { StoryCover } from "../../_components/StoryCover";
import { STORY_LIST, type Story } from "@/lib/mockStories";

const STATUS_BADGE: Record<string, "primary" | "success" | "warning"> = {
  "Đang ra": "primary",
  "Hoàn thành": "success",
  "Tạm ngưng": "warning",
};

function authHeaders(): HeadersInit {
  const token = getToken();
  return token ? { Authorization: `Bearer ${token}` } : {};
}

type AdminStoryRow = Story & { id?: string; isHidden?: boolean };

export default function AdminStoriesPage() {
  const { loading, user, logout, ready } = useRequireAuth(true);
  const [q, setQ] = useState("");
  const [dbStories, setDbStories] = useState<AdminStoryRow[]>([]);
  const [loadingStories, setLoadingStories] = useState(true);
  const [deletingSlug, setDeletingSlug] = useState<string | null>(null);
  const [togglingSlug, setTogglingSlug] = useState<string | null>(null);

  const loadStories = async () => {
    setLoadingStories(true);
    try {
      const res = await fetch("/api/admin/stories", { headers: authHeaders() });
      if (res.ok) {
        const data: { items: AdminStoryRow[] } = await res.json();
        setDbStories(data.items);
      }
    } catch {
      // Best-effort — vẫn hiển thị truyện mẫu nếu không tải được truyện thật
    } finally {
      setLoadingStories(false);
    }
  };

  useEffect(() => {
    if (ready) loadStories();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready]);

  if (loading || !ready) return <div className="loading-screen">Đang tải…</div>;

  // dbStories giờ gồm cả truyện mẫu ĐÃ được đồng bộ (xem ensureMockStoriesSeeded)
  // -> khử trùng theo slug, ưu tiên bản DB (có id, sửa/ẩn/xóa được) thay vì
  // bản tĩnh cũ trong STORY_LIST để không hiện 2 dòng cho cùng 1 truyện.
  const dbSlugs = new Set(dbStories.map((s) => s.slug));
  const items: AdminStoryRow[] = [...dbStories, ...STORY_LIST.filter((s) => !dbSlugs.has(s.slug))].filter((t) =>
    t.title.toLowerCase().includes(q.toLowerCase()),
  );

  const handleToggleHidden = async (row: AdminStoryRow) => {
    if (!row.id) return; // Truyện mẫu tĩnh — chưa có API ẩn/hiện
    setTogglingSlug(row.slug);
    try {
      const res = await fetch(`/api/admin/stories/${row.id}/visibility`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json", ...authHeaders() },
        body: JSON.stringify({ hidden: !row.isHidden }),
      });
      if (res.ok) {
        setDbStories((prev) => prev.map((s) => (s.id === row.id ? { ...s, isHidden: !row.isHidden } : s)));
      }
    } finally {
      setTogglingSlug(null);
    }
  };

  const handleDelete = async (row: AdminStoryRow) => {
    if (!row.id) return; // Truyện mẫu tĩnh — chưa có API xóa
    if (!confirm(`Xóa truyện "${row.title}"? Hành động này không thể hoàn tác.`)) return;
    setDeletingSlug(row.slug);
    try {
      const res = await fetch(`/api/admin/stories/${row.id}`, { method: "DELETE", headers: authHeaders() });
      if (res.ok) setDbStories((prev) => prev.filter((s) => s.id !== row.id));
    } finally {
      setDeletingSlug(null);
    }
  };

  return (
    <AdminShell active="stories" title="Quản lý truyện" user={user!} onLogout={logout}>
      <div className="table-toolbar">
        <div className="table-toolbar__filters">
          <input placeholder="🔍 Tìm tên truyện, tác giả…" value={q} onChange={(e) => setQ(e.target.value)} style={{ minWidth: 220 }} />
          <select><option>Thể loại: Tất cả</option></select>
          <select><option>Trạng thái: Tất cả</option></select>
        </div>
        <Link href="/admin/stories/new" className="btn btn--primary">+ Thêm truyện</Link>
      </div>

      {loadingStories && <p style={{ color: "var(--text-muted, #777)" }}>Đang tải danh sách truyện…</p>}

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
                    coverUrl={t.coverUrl}
                    style={{ width: 32, height: 32, borderRadius: 8, color: "#fff", display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 800 }}
                  />
                </td>
                <td>{t.title}</td>
                <td>{t.author}</td>
                <td>{t.genres.join(", ")}</td>
                <td>{t.chapterCount}</td>
                <td>
                  <span className={`badge badge--${STATUS_BADGE[t.status]}`}>{t.status}</span>{" "}
                  {t.isHidden && <span className="badge badge--warning">Đã ẩn</span>}
                </td>
                <td>
                  {t.id ? (
                    <Link href={`/admin/stories/${t.id}/edit`} className="link" style={{ marginRight: 8 }}>Sửa</Link>
                  ) : (
                    <button
                      className="link"
                      disabled
                      title="Truyện mẫu demo — chưa hỗ trợ sửa"
                      style={{ background: "none", border: "none", cursor: "not-allowed", opacity: 0.4, marginRight: 8 }}
                    >
                      Sửa
                    </button>
                  )}
                  <button
                    className="link"
                    style={{ background: "none", border: "none", cursor: t.id ? "pointer" : "not-allowed", opacity: t.id ? 1 : 0.4, marginRight: 8 }}
                    disabled={!t.id || togglingSlug === t.slug}
                    title={t.id ? (t.isHidden ? "Hiện lại truyện này" : "Ẩn truyện này khỏi trang công khai") : "Truyện mẫu demo — chưa hỗ trợ ẩn"}
                    onClick={() => handleToggleHidden(t)}
                  >
                    {togglingSlug === t.slug ? "Đang lưu…" : t.isHidden ? "Hiện" : "Ẩn"}
                  </button>
                  <button
                    className="link"
                    style={{ background: "none", border: "none", cursor: t.id ? "pointer" : "not-allowed", color: "var(--danger-text)", opacity: t.id ? 1 : 0.4 }}
                    disabled={!t.id || deletingSlug === t.slug}
                    title={t.id ? "Xóa truyện này" : "Truyện mẫu demo — chưa hỗ trợ xóa"}
                    onClick={() => handleDelete(t)}
                  >
                    {deletingSlug === t.slug ? "Đang xóa…" : "Xóa"}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </AdminShell>
  );
}
