"use client";

// Trang Tài khoản — "Đổi mật khẩu" gọi THẬT API /api/auth/change-password.
// Phần "Chỉnh sửa hồ sơ" / "Quyền riêng tư" chưa có API tương ứng nên để tĩnh (demo giao diện).
import { useState, type FormEvent } from "react";
import { getToken, useRequireAuth } from "@/lib/clientAuth";
import { SiteNavbar } from "../_components/SiteNavbar";

export default function AccountPage() {
  const { loading, user, logout, ready } = useRequireAuth();
  const [oldPassword, setOldPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [notice, setNotice] = useState<{ kind: "error" | "ok"; content: string } | null>(null);
  const [submitting, setSubmitting] = useState(false);

  if (loading || !ready) return <div className="loading-screen">Đang tải…</div>;
  const initial = user!.displayName.trim()[0]?.toUpperCase() ?? "?";

  const handleChangePassword = async (e: FormEvent) => {
    e.preventDefault();
    setNotice(null);
    setSubmitting(true);
    try {
      const res = await fetch("/api/auth/change-password", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${getToken()}` },
        body: JSON.stringify({ oldPassword, newPassword }),
      });
      const data = await res.json();
      if (!res.ok) {
        setNotice({ kind: "error", content: data?.error?.message ?? "Đổi mật khẩu thất bại." });
        return;
      }
      setNotice({ kind: "ok", content: "Đổi mật khẩu thành công." });
      setOldPassword("");
      setNewPassword("");
    } catch {
      setNotice({ kind: "error", content: "Không thể kết nối tới máy chủ." });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="page">
      <SiteNavbar user={user!} active="account" onLogout={logout} />
      <main className="container">
        <div className="account-cover" />
        <div className="account-head">
          <div className="account-head__left">
            <div className="account-head__avatar">{initial}</div>
            <div>
              <h2>{user!.displayName}</h2>
              <p>
                @{user!.username} · {user!.email}
              </p>
            </div>
          </div>
          <button className="btn btn--outline">Chỉnh sửa hồ sơ</button>
        </div>

        <div className="account-grid">
          <div>
            <div className="panel">
              <h3>Quyền riêng tư</h3>
              <p style={{ fontSize: 12.5, color: "var(--text-muted)", marginTop: -8 }}>Ai được xem hồ sơ / bài đăng</p>
              <label className="radio-row">
                <input type="radio" name="rieng-tu" /> Công khai
              </label>
              <label className="radio-row">
                <input type="radio" name="rieng-tu" defaultChecked /> Bạn bè
              </label>
              <label className="radio-row">
                <input type="radio" name="rieng-tu" /> Chỉ mình tôi
              </label>
              <button className="btn btn--primary btn--block" style={{ marginTop: 12 }} disabled title="Chưa có API lưu thiết lập riêng tư">
                Lưu thiết lập
              </button>
              <button className="btn btn--danger-outline btn--block" style={{ marginTop: 10 }} onClick={logout}>
                Đăng xuất
              </button>
            </div>
          </div>

          <div>
            <div className="panel">
              <h3>Chỉnh sửa hồ sơ</h3>
              <div className="field">
                <label>Tên hiển thị</label>
                <input defaultValue={user!.displayName} disabled title="Chưa có API cập nhật hồ sơ" />
              </div>
              <div className="field">
                <label>Mô tả bản thân</label>
                <input placeholder="Mê truyện kiếm hiệp" disabled title="Chưa có API cập nhật hồ sơ" />
              </div>
              <button className="btn btn--primary" disabled title="Chưa có API cập nhật hồ sơ">
                Lưu hồ sơ
              </button>
            </div>

            <div className="panel">
              <h3>Đổi mật khẩu</h3>
              {notice && (
                <div className={notice.kind === "ok" ? "success-banner" : "error-banner"}>{notice.content}</div>
              )}
              <form onSubmit={handleChangePassword}>
                <div className="field">
                  <label>Mật khẩu cũ</label>
                  <input type="password" value={oldPassword} onChange={(e) => setOldPassword(e.target.value)} required />
                </div>
                <div className="field">
                  <label>Mật khẩu mới</label>
                  <input type="password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} required minLength={8} />
                </div>
                <button type="submit" className="btn btn--primary" disabled={submitting}>
                  {submitting ? "Đang lưu…" : "Đổi mật khẩu"}
                </button>
              </form>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
