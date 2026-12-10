"use client";

// Quản lý người dùng (AD-06) — GỌI THẬT API /api/admin/users (list + khóa/mở khóa + đổi vai trò).
import { useCallback, useEffect, useState } from "react";
import { layToken, useYeuCauDangNhap } from "@/lib/clientAuth";
import { AdminShell } from "../../_components/AdminShell";

interface NguoiDungAdmin {
  id: string;
  email: string;
  username: string;
  displayName: string;
  role: "USER" | "ADMIN";
  isLocked: boolean;
  createdAt: string;
}

export default function TrangQuanLyNguoiDung() {
  const { dangTai, nguoiDung, dangXuat, sanSang } = useYeuCauDangNhap(true);
  const [q, setQ] = useState("");
  const [role, setRole] = useState("");
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(1);
  const [ds, setDs] = useState<NguoiDungAdmin[]>([]);
  const [totalPages, setTotalPages] = useState(1);
  const [dangTaiDanhSach, setDangTaiDanhSach] = useState(false);
  const [loi, setLoi] = useState<string | null>(null);

  const taiDanhSach = useCallback(async () => {
    setDangTaiDanhSach(true);
    setLoi(null);
    try {
      const params = new URLSearchParams({ page: String(page), pageSize: "10" });
      if (q.trim()) params.set("q", q.trim());
      if (role) params.set("role", role);
      if (status) params.set("status", status);
      const res = await fetch(`/api/admin/users?${params}`, { headers: { Authorization: `Bearer ${layToken()}` } });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error?.message ?? "Lỗi tải danh sách");
      setDs(data.items);
      setTotalPages(data.totalPages);
    } catch (e: any) {
      setLoi(e.message ?? "Không tải được danh sách người dùng.");
    } finally {
      setDangTaiDanhSach(false);
    }
  }, [page, q, role, status]);

  useEffect(() => {
    if (sanSang) taiDanhSach();
  }, [sanSang, taiDanhSach]);

  const xuLyKhoaMoKhoa = async (u: NguoiDungAdmin) => {
    let reason: string | undefined;
    if (!u.isLocked) {
      reason = window.prompt(`Lý do khóa tài khoản "${u.displayName}"?`) ?? undefined;
      if (!reason) return; // bắt buộc có lý do khi khóa
    }
    const res = await fetch(`/api/admin/users/${u.id}/status`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${layToken()}` },
      body: JSON.stringify({ locked: !u.isLocked, reason }),
    });
    const data = await res.json();
    if (!res.ok) {
      alert(data?.error?.message ?? "Thao tác thất bại.");
      return;
    }
    taiDanhSach();
  };

  const xuLyDoiVaiTro = async (u: NguoiDungAdmin) => {
    const vaiTroMoi = u.role === "ADMIN" ? "USER" : "ADMIN";
    if (!window.confirm(`Đổi vai trò "${u.displayName}" thành ${vaiTroMoi}?`)) return;
    const res = await fetch(`/api/admin/users/${u.id}/role`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${layToken()}` },
      body: JSON.stringify({ role: vaiTroMoi }),
    });
    const data = await res.json();
    if (!res.ok) {
      alert(data?.error?.message ?? "Thao tác thất bại.");
      return;
    }
    taiDanhSach();
  };

  if (dangTai || !sanSang) return <div className="loading-screen">Đang tải…</div>;

  return (
    <AdminShell active="nguoi-dung" title="Quản lý người dùng" nguoiDung={nguoiDung!} onDangXuat={dangXuat}>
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

      {loi && <div className="error-banner">{loi}</div>}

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
            {dangTaiDanhSach ? (
              <tr><td colSpan={6} style={{ textAlign: "center", color: "var(--text-muted)" }}>Đang tải…</td></tr>
            ) : ds.length === 0 ? (
              <tr><td colSpan={6} style={{ textAlign: "center", color: "var(--text-muted)" }}>Không có người dùng nào.</td></tr>
            ) : (
              ds.map((u) => (
                <tr key={u.id}>
                  <td>{u.displayName}</td>
                  <td>{u.email}</td>
                  <td><span className={`badge ${u.role === "ADMIN" ? "badge--purple" : "badge--gray"}`}>{u.role === "ADMIN" ? "Admin" : "Member"}</span></td>
                  <td><span className={`badge ${u.isLocked ? "badge--danger" : "badge--success"}`}>{u.isLocked ? "Bị khóa" : "Hoạt động"}</span></td>
                  <td>{new Date(u.createdAt).toLocaleDateString("vi-VN")}</td>
                  <td>
                    <button className="link" onClick={() => xuLyKhoaMoKhoa(u)} style={{ background: "none", border: "none", cursor: "pointer", marginRight: 10 }}>
                      {u.isLocked ? "Mở khóa" : "Khóa"}
                    </button>
                    <button
                      className="link"
                      onClick={() => xuLyDoiVaiTro(u)}
                      disabled={u.id === nguoiDung!.id}
                      title={u.id === nguoiDung!.id ? "Không thể tự đổi vai trò của chính mình" : ""}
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
        <button disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>‹</button>
        <span style={{ display: "flex", alignItems: "center", padding: "0 10px", fontSize: 13 }}>
          Trang {page} / {totalPages}
        </span>
        <button disabled={page >= totalPages} onClick={() => setPage((p) => p + 1)}>›</button>
      </div>
    </AdminShell>
  );
}
