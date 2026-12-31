"use client";

// Register page (U-01) — calls the real POST /api/auth/register endpoint.
//
// Feature #11: errors used to rely partly on the browser's native HTML5
// validation bubbles (triggered by the `required`/`minLength`/`type="email"`
// attributes before any JS ran). We now disable that with `noValidate` on
// the <form> and do all validation ourselves, showing errors inline next to
// each field (plus a top-level banner for request/network-level errors).
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { TOKEN_STORAGE_KEY } from "@/lib/clientAuth";
import AuthShowcase from "../_components/AuthShowcase";
import { ThemeToggle } from "../_components/SiteNavbar";

// Mirrors the server's registerSchema (src/lib/validation.ts) so the user
// gets the same feedback instantly, without waiting for a round trip.
function validate(fields: {
  email: string;
  username: string;
  displayName: string;
  password: string;
  confirmPassword: string;
  agreed: boolean;
}) {
  const errors: Record<string, string> = {};

  if (!fields.email.trim()) errors.email = "Vui lòng nhập email.";
  else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(fields.email.trim())) errors.email = "Email không hợp lệ.";

  if (!fields.username.trim()) errors.username = "Vui lòng nhập tên đăng nhập.";
  else if (fields.username.trim().length < 3) errors.username = "Tên đăng nhập tối thiểu 3 ký tự.";
  else if (fields.username.trim().length > 30) errors.username = "Tên đăng nhập tối đa 30 ký tự.";
  else if (!/^[A-Za-z0-9_.]+$/.test(fields.username.trim()))
    errors.username = "Tên đăng nhập chỉ gồm chữ, số, dấu \"_\" và \".\".";

  if (!fields.displayName.trim()) errors.displayName = "Vui lòng nhập tên hiển thị.";
  else if (fields.displayName.trim().length > 50) errors.displayName = "Tên hiển thị tối đa 50 ký tự.";

  if (!fields.password) errors.password = "Vui lòng nhập mật khẩu.";
  else if (fields.password.length < 8) errors.password = "Mật khẩu tối thiểu 8 ký tự.";
  else if (!(/[A-Za-z]/.test(fields.password) && /\d/.test(fields.password)))
    errors.password = "Mật khẩu phải có cả chữ và số.";

  if (!fields.confirmPassword) errors.confirmPassword = "Vui lòng nhập lại mật khẩu.";
  else if (fields.confirmPassword !== fields.password) errors.confirmPassword = "Mật khẩu nhập lại không khớp.";

  if (!fields.agreed) errors.agreed = "Bạn cần đồng ý Quy tắc cộng đồng để tiếp tục.";

  return errors;
}

export default function RegisterPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [username, setUsername] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [agreed, setAgreed] = useState(true);

  // Field-level errors (shown right under each input) + a top-level banner for
  // request/network errors that aren't tied to one specific field.
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleRegister = async (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);

    const errors = validate({ email, username, displayName, password, confirmPassword, agreed });
    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) return; // Stop here; each field shows its own message

    setSubmitting(true);
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, username, displayName, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        // If the server returned per-field validation details, surface those too
        const details: { field: string; message: string }[] = data?.error?.details ?? [];
        if (details.length > 0) {
          const serverErrors: Record<string, string> = {};
          for (const d of details) serverErrors[d.field] = d.message;
          setFieldErrors((prev) => ({ ...prev, ...serverErrors }));
        }
        setFormError(data?.error?.message ?? "Đăng ký thất bại, vui lòng thử lại.");
        return;
      }
      // Registration automatically logs the user in (the response includes an accessToken)
      localStorage.setItem(TOKEN_STORAGE_KEY, data.accessToken);
      router.replace("/");
    } catch {
      setFormError("Không thể kết nối tới máy chủ. Vui lòng kiểm tra kết nối và thử lại.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="auth-split">
      {/* User-requested: thêm nút chỉnh sáng/tối cho cả trang Đăng ký (dùng
          chung component ThemeToggle với navbar, trang này chưa có navbar). */}
      <div className="auth-login__theme-toggle">
        <ThemeToggle />
      </div>

      <div className="auth-split__panel">
        <AuthShowcase />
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

      <div className="auth-split__form-side">
        {/* noValidate: we handle every validation message ourselves instead of
            letting the browser show its own default-language popups */}
        <form className="auth-form" onSubmit={handleRegister} noValidate>
          <h1>Tạo tài khoản</h1>
          <p className="subtitle">Đăng ký miễn phí để lưu truyện yêu thích và tham gia cộng đồng.</p>

          {formError && <div className="error-banner">{formError}</div>}

          <div className="field">
            <label htmlFor="email">Email</label>
            <input
              id="email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="nguyenvana@email.com"
              aria-invalid={!!fieldErrors.email}
            />
            {fieldErrors.email && <p className="field-error">{fieldErrors.email}</p>}
          </div>
          <div className="field">
            <label htmlFor="username">Tên đăng nhập</label>
            <input
              id="username"
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="nguyenvana"
              aria-invalid={!!fieldErrors.username}
            />
            {fieldErrors.username && <p className="field-error">{fieldErrors.username}</p>}
          </div>
          <div className="field">
            <label htmlFor="displayName">Tên hiển thị</label>
            <input
              id="displayName"
              type="text"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              placeholder="Nguyễn Văn A"
              aria-invalid={!!fieldErrors.displayName}
            />
            {fieldErrors.displayName && <p className="field-error">{fieldErrors.displayName}</p>}
          </div>
          <div className="field">
            <label htmlFor="password">Mật khẩu</label>
            <input
              id="password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Tối thiểu 8 ký tự, có chữ và số"
              aria-invalid={!!fieldErrors.password}
            />
            {fieldErrors.password && <p className="field-error">{fieldErrors.password}</p>}
          </div>
          <div className="field">
            <label htmlFor="confirmPassword">Nhập lại mật khẩu</label>
            <input
              id="confirmPassword"
              type="password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Nhập lại mật khẩu"
              aria-invalid={!!fieldErrors.confirmPassword}
            />
            {fieldErrors.confirmPassword && <p className="field-error">{fieldErrors.confirmPassword}</p>}
          </div>
          <label className="checkbox-row">
            <input type="checkbox" checked={agreed} onChange={(e) => setAgreed(e.target.checked)} />
            Tôi đồng ý Quy tắc cộng đồng
          </label>
          {fieldErrors.agreed && <p className="field-error">{fieldErrors.agreed}</p>}

          <button type="submit" className="btn btn--primary btn--block" disabled={submitting}>
            {submitting ? "Đang đăng ký…" : "Đăng ký"}
          </button>

          <p style={{ textAlign: "center", marginTop: 16, fontSize: 13.5 }}>
            Đã có tài khoản? <Link href="/" className="link">Đăng nhập</Link>
          </p>
        </form>
      </div>
    </div>
  );
}
