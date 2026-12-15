"use client"; // Trang này cần tương tác (state, fetch, localStorage) nên phải là Client Component

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { TOKEN_STORAGE_KEY, useUser } from "@/lib/clientAuth";
import { SiteNavbar } from "./_components/SiteNavbar";
import { STORY_LIST, getCoverInitial } from "@/lib/mockStories";

export default function TrangHome() {
  const { loading, user, setUser, logout } = useUser();

  // Trong lúc đang kiểm tra token, hiển thị màn hình chờ ngắn gọn
  if (loading) {
    return (
      <div className="page">
        <div className="loading-screen">Đang tải…</div>
      </div>
    );
  }

  // Chưa đăng nhập -> hiển thị form đăng nhập
  if (!user) {
    return <ManHinhDangNhap onDangNhapThanhCong={(u) => setUser(u)} />;
  }

  // Đã đăng nhập -> hiển thị trang chủ
  return <ManHinhHome user={user} onDangXuat={logout} />;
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
      localStorage.setItem(TOKEN_STORAGE_KEY, data.accessToken);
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
            Chưa có tài khoản? <Link href="/register" className="link">Đăng ký ngay</Link>
          </p>
        </form>
      </div>
    </div>
  );
}

// ===================== Màn hình Home (hiển thị sau khi đăng nhập) =====================
function ManHinhHome({ user, onDangXuat }: { user: any; onDangXuat: () => void }) {
  const moiCapNhat = STORY_LIST.slice(0, 5);
  const coverChips = STORY_LIST.slice(0, 3);

  return (
    <div className="page">
      <SiteNavbar user={user} active="trang-chu" onDangXuat={onDangXuat} />

      <main className="container">
        <section className="hero-banner">
          <div className="hero-banner__text">
            <h1>Đọc truyện &amp; nghe bằng giọng AI</h1>
            <p>Hàng nghìn truyện cập nhật mỗi ngày</p>
            <Link href="/stories" className="btn" style={{ background: "#fff", color: "var(--primary)" }}>
              Khám phá ngay
            </Link>
          </div>
          <div className="hero-banner__covers">
            {coverChips.map((t) => (
              <div key={t.slug} className="cover-chip" style={{ background: t.coverColor }}>
                {getCoverInitial(t.title)}
              </div>
            ))}
          </div>
        </section>

        {user.role === "ADMIN" && (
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
          <Link href="/stories" className="link" style={{ fontSize: 13.5 }}>
            Xem tất cả ›
          </Link>
        </h2>
        <div className="story-grid">
          {moiCapNhat.map((truyen) => (
            <article className="story-card" key={truyen.slug}>
              <div className="story-card__cover" style={{ background: truyen.coverColor }}>
                {truyen.firstChapterContent && <span className="badge badge--primary story-card__ai-tag">Nghe AI</span>}
                {getCoverInitial(truyen.title)}
              </div>
              <div className="story-card__body">
                <h3 className="story-card__title">{truyen.title}</h3>
                <p className="story-card__author">
                  {truyen.author} · {truyen.genres[0]}
                </p>
                <p className="story-card__rating">
                  ★ {truyen.rating.toFixed(1)} · {truyen.chapterCount} chương
                </p>
                <div className="story-card__actions">
                  <Link href={`/stories/${truyen.slug}`} className="btn btn--sm btn--primary">
                    Đọc tiếp
                  </Link>
                  <Link href={`/listen/${truyen.slug}`} className="btn btn--sm">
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
