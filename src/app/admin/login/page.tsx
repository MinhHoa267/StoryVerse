"use client";

// Đăng nhập quản trị — dùng CHUNG API /api/auth/login với trang user, chỉ thêm bước
// kiểm tra role === "ADMIN" sau khi đăng nhập (dự án không có API đăng nhập admin riêng).
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { TOKEN_STORAGE_KEY } from "@/lib/clientAuth";

export default function TrangDangNhapAdmin() {
  const router = useRouter();
  const [diDanh, setDinhDanh] = useState("");
  const [matKhau, setMatKhau] = useState("");
  const [ghiNho, setGhiNho] = useState(false);
  const [loi, setLoi] = useState<string | null>(null);
  const [dangGui, setDangGui] = useState(false);

  const xuLyDangNhap = async (e: FormEvent) => {
    e.preventDefault();
    setLoi(null);
    setDangGui(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ identifier: diDanh, password: matKhau, rememberMe: ghiNho }),
      });
      const data = await res.json();
      if (!res.ok) {
        setLoi(data?.error?.message ?? "Đăng nhập thất bại.");
        return;
      }
      if (data.user.role !== "ADMIN") {
        setLoi("Tài khoản này không có quyền quản trị (Admin).");
        return;
      }
      localStorage.setItem(TOKEN_STORAGE_KEY, data.accessToken);
      router.replace("/admin");
    } catch {
      setLoi("Không thể kết nối tới máy chủ.");
    } finally {
      setDangGui(false);
    }
  };

  return (
    <div className="auth-split">
      <div className="auth-split__panel">
        <div className="auth-split__brand">
          <img src="/logo.svg" alt="" />
          TruyệnAI Admin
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
        <form className="auth-form" onSubmit={xuLyDangNhap}>
          <h1>Đăng nhập quản trị</h1>
          <p className="subtitle">Chỉ dành cho tài khoản có vai trò Admin.</p>

          {loi && <div className="error-banner">{loi}</div>}

          <div className="field">
            <label>Email / Tên đăng nhập</label>
            <input value={diDanh} onChange={(e) => setDinhDanh(e.target.value)} placeholder="admin@truyenai.vn" required />
          </div>
          <div className="field">
            <label>Mật khẩu</label>
            <input type="password" value={matKhau} onChange={(e) => setMatKhau(e.target.value)} placeholder="••••••••" required />
          </div>
          <div className="field-row-between">
            <label className="checkbox-row" style={{ marginBottom: 0 }}>
              <input type="checkbox" checked={ghiNho} onChange={(e) => setGhiNho(e.target.checked)} />
              Ghi nhớ đăng nhập
            </label>
            <span className="link">Quên mật khẩu?</span>
          </div>
          <button type="submit" className="btn btn--primary btn--block" disabled={dangGui}>
            {dangGui ? "Đang đăng nhập…" : "Đăng nhập Admin"}
          </button>
        </form>
      </div>
    </div>
  );
}
