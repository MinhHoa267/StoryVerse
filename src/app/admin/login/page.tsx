"use client";

// Đăng nhập quản trị — dùng CHUNG API /api/auth/login với trang user, chỉ thêm bước
// kiểm tra role === "ADMIN" sau khi đăng nhập (dự án không có API đăng nhập admin riêng).
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { TOKEN_STORAGE_KEY } from "@/lib/clientAuth";

export default function AdminLoginPage() {
  const router = useRouter();
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [rememberMe, setRememberMe] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleLogin = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ identifier, password, rememberMe }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data?.error?.message ?? "Đăng nhập thất bại.");
        return;
      }
      if (data.user.role !== "ADMIN") {
        setError("Tài khoản này không có quyền quản trị (Admin).");
        return;
      }
      localStorage.setItem(TOKEN_STORAGE_KEY, data.accessToken);
      router.replace("/admin");
    } catch {
      setError("Không thể kết nối tới máy chủ.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="auth-split">
      <div className="auth-split__panel">
        <div className="auth-split__brand">
          <img src="/logo.svg" alt="" />
          StoryVerse Admin
        </div>
        <h1 className="auth-split__title">
          Trung tâm
          <br />
          quản trị nội dung.
        </h1>
        <p className="auth-split__desc">
          Hàng nghìn truyện, nghe không giới hạn với giọng đọc AI tự nhiên và cộng đồng độc giả sôi động.
        </p>
      </div>

      <div className="auth-split__form-side">
        <form className="auth-form" onSubmit={handleLogin}>
          <h1>Đăng nhập quản trị</h1>
          <p className="subtitle">Chỉ dành cho tài khoản có vai trò Admin.</p>

          {error && <div className="error-banner">{error}</div>}

          <div className="field">
            <label>Email / Tên đăng nhập</label>
            <input value={identifier} onChange={(e) => setIdentifier(e.target.value)} placeholder="admin@truyenai.vn" required />
          </div>
          <div className="field">
            <label>Mật khẩu</label>
            <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="••••••••" required />
          </div>
          <div className="field-row-between">
            <label className="checkbox-row" style={{ marginBottom: 0 }}>
              <input type="checkbox" checked={rememberMe} onChange={(e) => setRememberMe(e.target.checked)} />
              Ghi nhớ đăng nhập
            </label>
            <span className="link">Quên mật khẩu?</span>
          </div>
          <button type="submit" className="btn btn--primary btn--block" disabled={submitting}>
            {submitting ? "Đang đăng nhập…" : "Đăng nhập Admin"}
          </button>
        </form>
      </div>
    </div>
  );
}
