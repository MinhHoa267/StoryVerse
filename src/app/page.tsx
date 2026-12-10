"use client"; // Trang này cần tương tác (state, fetch, localStorage) nên phải là Client Component

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { KHOA_LUU_TOKEN, useNguoiDung } from "@/lib/clientAuth";
import { SiteNavbar } from "./_components/SiteNavbar";
import { DANH_SACH_TRUYEN, chuCaiBia } from "@/lib/mockStories";

export default function TrangHome() {
  const { dangTai, nguoiDung, setNguoiDung, dangXuat } = useNguoiDung();

  // Trong lúc đang kiểm tra token, hiển thị màn hình chờ ngắn gọn
  if (dangTai) {
    return (
      <div className="page">
        <div className="loading-screen">Đang tải…</div>
      </div>
    );
  }

  // Chưa đăng nhập -> hiển thị form đăng nhập
  if (!nguoiDung) {
    return <ManHinhDangNhap onDangNhapThanhCong={(u) => setNguoiDung(u)} />;
  }

  // Đã đăng nhập -> hiển thị trang chủ
  return <ManHinhHome nguoiDung={nguoiDung} onDangXuat={dangXuat} />;
}

// ===================== Login screen (shown when there's no token yet) =====================
function ManHinhDangNhap({ onDangNhapThanhCong }: { onDangNhapThanhCong: (u: any) => void }) {
  const [identifier, setIdentifier] = useState(""); // Email or username entered by the user
  const [password, setPassword] = useState("");
  const [rememberMe, setRememberMe] = useState(false);
  // Field-level errors shown under each input, instead of the browser's native
  // HTML5 validation popups (feature #11: those were disabled with noValidate below)
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null); // Request/network-level error banner
  const [submitting, setSubmitting] = useState(false);

  const handleLogin = async (e: FormEvent) => {
    e.preventDefault(); // Stop the browser's default form submit (full page reload)
    setFormError(null);

    const errors: Record<string, string> = {};
    if (!identifier.trim()) errors.identifier = "Please enter your email or username.";
    if (!password) errors.password = "Please enter your password.";
    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) return;

    setSubmitting(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ identifier, password, rememberMe }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFormError(data?.error?.message ?? "Login failed, please try again.");
        return;
      }
      localStorage.setItem(KHOA_LUU_TOKEN, data.accessToken);
      onDangNhapThanhCong(data.user);
    } catch {
      setFormError("Couldn't connect to the server. Check your connection and try again.");
    } finally {
      setSubmitting(false);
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
        {/* noValidate: validation messages are our own, not the browser's default-language popups */}
        <form className="auth-form" onSubmit={handleLogin} noValidate>
          <h1>Đăng nhập</h1>
          <p className="subtitle">Chào mừng trở lại! Đăng nhập để đọc tiếp truyện của bạn.</p>

          {formError && <div className="error-banner">{formError}</div>}

          <div className="field">
            <label htmlFor="identifier">Email / Tên đăng nhập</label>
            <input
              id="identifier"
              type="text"
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              placeholder="nguyenvana@email.com"
              aria-invalid={!!fieldErrors.identifier}
            />
            {fieldErrors.identifier && <p className="field-error">{fieldErrors.identifier}</p>}
          </div>
          <div className="field">
            <label htmlFor="password">Mật khẩu</label>
            <input
              id="password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              aria-invalid={!!fieldErrors.password}
            />
            {fieldErrors.password && <p className="field-error">{fieldErrors.password}</p>}
          </div>
          <div className="field-row-between">
            <label className="checkbox-row" style={{ marginBottom: 0 }}>
              <input type="checkbox" checked={rememberMe} onChange={(e) => setRememberMe(e.target.checked)} />
              Ghi nhớ đăng nhập
            </label>
            <span className="link">Quên mật khẩu?</span>
          </div>

          <button type="submit" className="btn btn--primary btn--block" disabled={submitting}>
            {submitting ? "Đang đăng nhập…" : "Đăng nhập"}
          </button>

          <p style={{ textAlign: "center", marginTop: 16, fontSize: 13.5 }}>
            Chưa có tài khoản? <Link href="/dang-ky" className="link">Đăng ký ngay</Link>
          </p>
        </form>
      </div>
    </div>
  );
}

// ===================== Màn hình Home (hiển thị sau khi đăng nhập) =====================
function ManHinhHome({ nguoiDung, onDangXuat }: { nguoiDung: any; onDangXuat: () => void }) {
  const moiCapNhat = DANH_SACH_TRUYEN.slice(0, 5);
  const coverChips = DANH_SACH_TRUYEN.slice(0, 3);

  return (
    <div className="page">
      <SiteNavbar nguoiDung={nguoiDung} active="trang-chu" onDangXuat={onDangXuat} />

      <main className="container">
        <section className="hero-banner">
          <div className="hero-banner__text">
            <h1>Đọc truyện &amp; nghe bằng giọng AI</h1>
            <p>Hàng nghìn truyện cập nhật mỗi ngày</p>
            <Link href="/truyen" className="btn" style={{ background: "#fff", color: "var(--primary)" }}>
              Khám phá ngay
            </Link>
          </div>
          <div className="hero-banner__covers">
            {coverChips.map((t) => (
              <div key={t.slug} className="cover-chip" style={{ background: t.mauNen }}>
                {chuCaiBia(t.tieuDe)}
              </div>
            ))}
          </div>
        </section>

        {nguoiDung.role === "ADMIN" && (
          <section className="admin-banner">
            <span>
              🛠️ Bạn đang đăng nhập với quyền <strong>Quản trị viên</strong>.
            </span>
            <Link href="/admin" className="btn btn--sm">
              Vào trang quản trị
            </Link>
          </section>
        )}

        <h2 className="section-title">
          ✨ Truyện mới cập nhật
          <Link href="/truyen" className="link" style={{ fontSize: 13.5 }}>
            Xem tất cả ›
          </Link>
        </h2>
        <div className="story-grid">
          {moiCapNhat.map((truyen) => (
            <article className="story-card" key={truyen.slug}>
              <div className="story-card__cover" style={{ background: truyen.mauNen }}>
                {truyen.noiDungChuongDau && <span className="badge badge--primary story-card__ai-tag">Nghe AI</span>}
                {chuCaiBia(truyen.tieuDe)}
              </div>
              <div className="story-card__body">
                <h3 className="story-card__title">{truyen.tieuDe}</h3>
                <p className="story-card__author">
                  {truyen.tacGia} · {truyen.theLoai[0]}
                </p>
                <p className="story-card__rating">
                  ★ {truyen.danhGia.toFixed(1)} · {truyen.soChuong} chương
                </p>
                <div className="story-card__actions">
                  <Link href={`/truyen/${truyen.slug}`} className="btn btn--sm btn--primary">
                    Đọc tiếp
                  </Link>
                  <Link href={`/nghe/${truyen.slug}`} className="btn btn--sm">
                    🎧 Nghe AI
                  </Link>
                </div>
              </div>
            </article>
          ))}
        </div>
      </main>
    </div>
  );
}
