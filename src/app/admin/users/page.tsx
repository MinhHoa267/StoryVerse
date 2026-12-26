"use client";

// Quản lý người dùng (AD-06) — GỌI THẬT API /api/admin/users (list + khóa/mở khóa + đổi vai trò).
import { useCallback, useEffect, useState } from "react";
import { FiChevronLeft, FiChevronRight } from "react-icons/fi";
import { getToken, useRequireAuth } from "@/lib/clientAuth";
import { AdminShell } from "../../_components/AdminShell";

interface AdminUser {
  id: string;
  email: string;
  username: string;
  displayName: string;
  role: "USER" | "ADMIN";
  isLocked: boolean;
  createdAt: string;
}

export default function AdminUsersPage() {
  const { loading, user, logout, ready } = useRequireAuth(true);
  const [q, setQ] = useState("");
  const [role, setRole] = useState("");
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(1);
  const [items, setItems] = useState<AdminUser[]>([]);
  const [totalPages, setTotalPages] = useState(1);
  const [loadingList, setLoadingList] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadList = useCallback(async () => {
    setLoadingList(true);
    setError(null);
    try {
      const params = new URLSearchParams({ page: String(page), pageSize: "10" });
      if (q.trim()) params.set("q", q.trim());
      if (role) params.set("role", role);
      if (status) params.set("status", status);
      const res = await fetch(`/api/admin/users?${params}`, { headers: { Authorization: `Bearer ${getToken()}` } });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error?.message ?? "Lỗi tải danh sách");
      setItems(data.items);
      setTotalPages(data.totalPages);
    } catch (e: any) {
      setError(e.message ?? "Không tải được danh sách người dùng.");
    } finally {
      setLoadingList(false);
    }
  }, [page, q, role, status]);

  useEffect(() => {
    if (ready) loadList();
  }, [ready, loadList]);

  const handleToggleLock = async (u: AdminUser) => {
    let reason: string | undefined;
    if (!u.isLocked) {
      reason = window.prompt(`Lý do khóa tài khoản "${u.displayName}"?`) ?? undefined;
      if (!reason) return; // bắt buộc có lý do khi khóa
    }
    const res = await fetch(`/api/admin/users/${u.id}/status`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${getToken()}` },
      body: JSON.stringify({ locked: !u.isLocked, reason }),
    });
    const data = await res.json();
    if (!res.ok) {
      alert(data?.error?.message ?? "Thao tác thất bại.");
      return;
    }
    loadList();
  };

  const handleChangeRole = async (u: AdminUser) => {
    const newRole = u.role === "ADMIN" ? "USER" : "ADMIN";
    if (!window.confirm(`Đổi vai trò "${u.displayName}" thành ${newRole}?`)) return;
    const res = await fetch(`/api/admin/users/${u.id}/role`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${getToken()}` },
      body: JSON.stringify({ role: newRole }),
    });
    const data = await res.json();
    if (!res.ok) {
      alert(data?.error?.message ?? "Thao tác thất bại.");
      return;
    }
    loadList();
  };

  if (loading || !ready) return <div className="loading-screen">Đang tải…</div>;

  return (
    <AdminShell active="users" title="Quản lý người dùng" user={user!} onLogout={logout}>
      <div className="table-toolbar">
        <div className="table-toolbar__filters">
          <input placeholder="🔍 Tìm tên, email…" value={q} onChange={(e) => (setQ(e.target.value), setPage(1))} style={{ minWidth: 220 }} />
          <select value={role} onChange={(e) => (setRole(e.target.value), setPage(1))}>
            <option value="">Vai trò: Tất cả</option>
            <option value="USER">Member</option>
            <option value="ADMIN">Admin</option>
          </select>
          <select value={status} onChange={(e) => (setStatus(e.target.value), setPage(1))}>
            <option value="">Trạng thái: Tất cả</option>
            <option value="active">Hoạt động</option>
            <option value="locked">Bị khóa</option>
          </select>
        </div>
      </div>

      {error && <div className="error-banner">{error}</div>}

      <div className="table-card">
        <table className="data-table">
          <thead>
            <tr>
              <th>Người dùng</th>
              <th>Email</th>
              <th>Vai trò</th>
              <th>Trạng thái</th>
              <th>Tham gia</th>
              <th>Thao tác</th>
            </tr>
          </thead>
          <tbody>
            {loadingList ? (
              <tr><td colSpan={6} style={{ textAlign: "center", color: "var(--text-muted)" }}>Đang tải…</td></tr>
            ) : items.length === 0 ? (
              <tr><td colSpan={6} style={{ textAlign: "center", color: "var(--text-muted)" }}>Không có người dùng nào.</td></tr>
            ) : (
              items.map((u) => (
                <tr key={u.id}>
                  <td>{u.displayName}</td>
                  <td>{u.email}</td>
                  <td><span className={`badge ${u.role === "ADMIN" ? "badge--purple" : "badge--gray"}`}>{u.role === "ADMIN" ? "Admin" : "Member"}</span></td>
                  <td><span className={`badge ${u.isLocked ? "badge--danger" : "badge--success"}`}>{u.isLocked ? "Bị khóa" : "Hoạt động"}</span></td>
                  <td>{new Date(u.createdAt).toLocaleDateString("vi-VN")}</td>
                  <td>
                    <button className="link" onClick={() => handleToggleLock(u)} style={{ background: "none", border: "none", cursor: "pointer", marginRight: 10 }}>
                      {u.isLocked ? "Mở khóa" : "Khóa"}
                    </button>
                    <button
                      className="link"
                      onClick={() => handleChangeRole(u)}
                      disabled={u.id === user!.id}
                      title={u.id === user!.id ? "Không thể tự đổi vai trò của chính mình" : ""}
                      style={{ background: "none", border: "none", cursor: "pointer" }}
                    >
                      Vai trò
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <div className="pagination">
        <button disabled={page <= 1} onClick={() => setPage((p) => p - 1)}><FiChevronLeft aria-hidden="true" /></button>
        <span style={{ display: "flex", alignItems: "center", padding: "0 10px", fontSize: 13 }}>
          Trang {page} / {totalPages}
        </span>
        <button disabled={page >= totalPages} onClick={() => setPage((p) => p + 1)}><FiChevronRight aria-hidden="true" /></button>
      </div>
    </AdminShell>
  );
}
