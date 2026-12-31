"use client"; // Trang này cần tương tác (state, fetch, localStorage) nên phải là Client Component

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { FaStar } from "react-icons/fa";
import { FiChevronRight, FiHeadphones, FiTool, FiZap } from "react-icons/fi";
import { TOKEN_STORAGE_KEY, useUser } from "@/lib/clientAuth";
import HotStoriesFlipbook from "./_components/HotStoriesFlipbook";
import MarqueeTitle from "./_components/MarqueeTitle";
import { SiteNavbar, ThemeToggle } from "./_components/SiteNavbar";
import { StoryCover } from "./_components/StoryCover";
import { useAllStories } from "./_components/useAllStories";

export default function HomePage() {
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
    return <LoginScreen onLoginSuccess={(u) => setUser(u)} />;
  }

  // Đã đăng nhập -> hiển thị trang chủ
  return <HomeScreen user={user} onLogout={logout} />;
}

// ===================== Login screen (shown when there's no token yet) =====================
function LoginScreen({ onLoginSuccess }: { onLoginSuccess: (u: any) => void }) {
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
    if (!identifier.trim()) errors.identifier = "Vui lòng nhập email hoặc tên đăng nhập.";
    if (!password) errors.password = "Vui lòng nhập mật khẩu.";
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
        setFormError(data?.error?.message ?? "Đăng nhập thất bại, vui lòng thử lại.");
        return;
      }
      localStorage.setItem(TOKEN_STORAGE_KEY, data.accessToken);
      onLoginSuccess(data.user);
    } catch {
      setFormError("Không thể kết nối tới máy chủ. Vui lòng kiểm tra kết nối và thử lại.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    // User-requested: đổi bố cục màn hình Đăng nhập — bên trái giờ chỉ còn
    // animation lật bìa truyện (full khung, không chữ/không nền màu); nền màu
    // tím-gradient + dòng tiêu đề giới thiệu được chuyển hẳn sang bên phải,
    // cùng với form đăng nhập (đặt trong 1 thẻ trắng nổi trên nền gradient đó).
    <div className="auth-login">
      {/* User-requested: thêm nút chỉnh sáng/tối cho cả trang Đăng nhập (trước
          đây chỉ có ở navbar, mà trang này chưa đăng nhập nên không có navbar). */}
      <div className="auth-login__theme-toggle">
        <ThemeToggle />
      </div>

      <div className="auth-login__gallery">
        <HotStoriesFlipbook full />
      </div>

      <div className="auth-login__panel">
        <div className="auth-login__intro">
          <div className="auth-split__brand">
            <img src="/logo.svg" alt="" />
            StoryVerse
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

        <div className="auth-login__form-card">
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
    </div>
  );
}

// ===================== Màn hình Home (hiển thị sau khi đăng nhập) =====================
function HomeScreen({ user, onLogout }: { user: any; onLogout: () => void }) {
  const { stories } = useAllStories(); // Truyện mẫu + truyện thật Admin vừa thêm
  const recentlyUpdated = stories.slice(0, 5);
  const coverChips = stories.slice(0, 3);

  return (
    <div className="page">
      <SiteNavbar user={user} active="home" onLogout={onLogout} />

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
              <StoryCover key={t.slug} slug={t.slug} title={t.title} coverColor={t.coverColor} coverUrl={t.coverUrl} className="cover-chip" />
            ))}
          </div>
        </section>

        {user.role === "ADMIN" && (
          <section className="admin-banner">
            <span>
              <FiTool aria-hidden="true" /> Bạn đang đăng nhập với quyền <strong>Quản trị viên</strong>.
            </span>
            <Link href="/admin" className="btn btn--sm">
              Vào trang quản trị
            </Link>
          </section>
        )}

        <h2 className="section-title">
          <span><FiZap aria-hidden="true" /> Truyện mới cập nhật</span>
          <Link href="/stories" className="link" style={{ fontSize: 13.5 }}>
            Xem tất cả <FiChevronRight aria-hidden="true" />
          </Link>
        </h2>
        <div className="story-grid">
          {recentlyUpdated.map((story) => (
            <article className="story-card" key={story.slug}>
              <StoryCover slug={story.slug} title={story.title} coverColor={story.coverColor} coverUrl={story.coverUrl} className="story-card__cover">
                {story.firstChapterContent && <span className="badge badge--primary story-card__ai-tag">Nghe AI</span>}
              </StoryCover>
              <div className="story-card__body">
                <h3 className="story-card__title">
                  <MarqueeTitle text={story.title} />
                </h3>
                {/* User-requested: dòng tác giả/thể loại cũng chạy marquee khi
                    quá dài, để các thẻ truyện luôn cao bằng nhau. */}
                <p className="story-card__author">
                  <MarqueeTitle text={`${story.author} · ${story.genres[0]}`} />
                </p>
                <p className="story-card__rating">
                  <FaStar aria-hidden="true" /> {story.rating.toFixed(1)} · {story.chapterCount} chương
                </p>
                <div className="story-card__actions">
                  <Link href={`/stories/${story.slug}`} className="btn btn--sm btn--primary">
                    Đọc tiếp
                  </Link>
                  <Link href={`/listen/${story.slug}`} className="btn btn--sm">
                    <FiHeadphones aria-hidden="true" /> Nghe AI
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
