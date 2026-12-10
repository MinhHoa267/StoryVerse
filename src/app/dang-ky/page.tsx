"use client";

// Trang Đăng ký (U-01) — gọi thật API POST /api/auth/register.
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { KHOA_LUU_TOKEN } from "@/lib/clientAuth";

export default function TrangDangKy() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [username, setUsername] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [matKhau, setMatKhau] = useState("");
  const [nhapLaiMatKhau, setNhapLaiMatKhau] = useState("");
  const [dongY, setDongY] = useState(true);
  const [loi, setLoi] = useState<string | null>(null);
  const [dangGui, setDangGui] = useState(false);

  const xuLyDangKy = async (e: FormEvent) => {
    e.preventDefault();
    setLoi(null);

    if (matKhau !== nhapLaiMatKhau) {
      setLoi("Mật khẩu nhập lại không khớp.");
      return;
    }
    if (!dongY) {
      setLoi("Bạn cần đồng ý Quy tắc cộng đồng để tiếp tục.");
      return;
    }

    setDangGui(true);
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, username, displayName, password: matKhau }),
      });
      const data = await res.json();
      if (!res.ok) {
        setLoi(data?.error?.message ?? "Đăng ký thất bại, vui lòng thử lại.");
        return;
      }
      // Đăng ký xong backend tự đăng nhập luôn (trả kèm accessToken) -> lưu token rồi vào trang chủ
      localStorage.setItem(KHOA_LUU_TOKEN, data.accessToken);
      router.replace("/");
    } catch {
      setLoi("Không thể kết nối tới máy chủ. Kiểm tra lại server hoặc đường truyền mạng.");
    } finally {
      setDangGui(false);
    }
  };

  return (
    <div className="auth-split">
      <div className="auth-split__panel">
        <div className="auth-split__brand">
          <img src="/logo.svg" alt="" />
          TruyệnAI
        </div>
        <h1 className="auth-split__title">
          Đọc truyện hay,
          <br />
          nghe bằng giọng AI.
        </h1>
        <p className="auth-split__desc">
          Hàng nghìn truyện, nghe không giới hạn với giọng đọc AI tự nhiên và cộng đồng độc giả sôi động.
        </p>
      </div>

      <div className="auth-split__form-side">
        <form className="auth-form" onSubmit={xuLyDangKy}>
          <h1>Tạo tài khoản</h1>
          <p className="subtitle">Đăng ký miễn phí để lưu truyện yêu thích và tham gia cộng đồng.</p>

          {loi && <div className="error-banner">{loi}</div>}

          <div className="field">
            <label htmlFor="email">Email</label>
            <input id="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="nguyenvana@email.com" required />
          </div>
          <div className="field">
            <label htmlFor="username">Tên đăng nhập</label>
            <input id="username" type="text" value={username} onChange={(e) => setUsername(e.target.value)} placeholder="nguyenvana" required minLength={3} maxLength={30} />
          </div>
          <div className="field">
            <label htmlFor="displayName">Tên hiển thị</label>
            <input id="displayName" type="text" value={displayName} onChange={(e) => setDisplayName(e.target.value)} placeholder="Nguyễn Văn A" required maxLength={50} />
          </div>
          <div className="field">
            <label htmlFor="matKhau">Mật khẩu</label>
            <input id="matKhau" type="password" value={matKhau} onChange={(e) => setMatKhau(e.target.value)} placeholder="Tối thiểu 8 ký tự" required minLength={8} />
          </div>
          <div className="field">
            <label htmlFor="nhapLai">Nhập lại mật khẩu</label>
            <input id="nhapLai" type="password" value={nhapLaiMatKhau} onChange={(e) => setNhapLaiMatKhau(e.target.value)} placeholder="Nhập lại mật khẩu" required />
          </div>
          <label className="checkbox-row">
            <input type="checkbox" checked={dongY} onChange={(e) => setDongY(e.target.checked)} />
            Tôi đồng ý Quy tắc cộng đồng
          </label>

          <button type="submit" className="btn btn--primary btn--block" disabled={dangGui}>
            {dangGui ? "Đang đăng ký…" : "Đăng ký"}
          </button>

          <p style={{ textAlign: "center", marginTop: 16, fontSize: 13.5 }}>
            Đã có tài khoản? <Link href="/" className="link">Đăng nhập</Link>
          </p>
        </form>
      </div>
    </div>
  );
}
