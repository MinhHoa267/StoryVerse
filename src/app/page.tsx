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

// ===================== Màn hình Đăng nhập (hiển thị khi chưa có token) =====================
function ManHinhDangNhap({ onDangNhapThanhCong }: { onDangNhapThanhCong: (u: any) => void }) {
  const [diDanh, setDinhDanh] = useState(""); // Email hoặc username người dùng nhập
  const [matKhau, setMatKhau] = useState("");
  const [ghiNho, setGhiNho] = useState(false); // Tương ứng "rememberMe" bên backend
  const [loi, setLoi] = useState<string | null>(null); // Thông báo lỗi hiển thị cho người dùng
  const [dangGui, setDangGui] = useState(false); // Chặn bấm nhiều lần khi đang chờ API

  const xuLyDangNhap = async (e: FormEvent) => {
    e.preventDefault(); // Chặn hành vi submit form mặc định của trình duyệt (tải lại trang)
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
        setLoi(data?.error?.message ?? "Đăng nhập thất bại, vui lòng thử lại.");
        return;
      }
      localStorage.setItem(KHOA_LUU_TOKEN, data.accessToken);
      onDangNhapThanhCong(data.user);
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
        <form className="auth-form" onSubmit={xuLyDangNhap}>
          <h1>Đăng nhập</h1>
          <p className="subtitle">Chào mừng trở lại! Đăng nhập để đọc tiếp truyện của bạn.</p>

          {loi && <div className="error-banner">{loi}</div>}

          <div className="field">
            <label htmlFor="dinhDanh">Email / Tên đăng nhập</label>
            <input
              id="dinhDanh"
              type="text"
              value={diDanh}
              onChange={(e) => setDinhDanh(e.target.value)}
              placeholder="nguyenvana@email.com"
              required
            />
          </div>
          <div className="field">
            <label htmlFor="matKhau">Mật khẩu</label>
            <input
              id="matKhau"
              type="password"
              value={matKhau}
              onChange={(e) => setMatKhau(e.target.value)}
              placeholder="••••••••"
              required
            />
          </div>
          <div className="field-row-between">
            <label className="checkbox-row" style={{ marginBottom: 0 }}>
              <input type="checkbox" checked={ghiNho} onChange={(e) => setGhiNho(e.target.checked)} />
              Ghi nhớ đăng nhập
            </label>
            <span className="link">Quên mật khẩu?</span>
          </div>

          <button type="submit" className="btn btn--primary btn--block" disabled={dangGui}>
            {dangGui ? "Đang đăng nhập…" : "Đăng nhập"}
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
