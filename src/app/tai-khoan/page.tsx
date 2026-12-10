"use client";

// Trang Tài khoản — "Đổi mật khẩu" gọi THẬT API /api/auth/change-password.
// Phần "Chỉnh sửa hồ sơ" / "Quyền riêng tư" chưa có API tương ứng nên để tĩnh (demo giao diện).
import { useState, type FormEvent } from "react";
import { layToken, useYeuCauDangNhap } from "@/lib/clientAuth";
import { SiteNavbar } from "../_components/SiteNavbar";

export default function TrangTaiKhoan() {
  const { dangTai, nguoiDung, dangXuat, sanSang } = useYeuCauDangNhap();
  const [matKhauCu, setMatKhauCu] = useState("");
  const [matKhauMoi, setMatKhauMoi] = useState("");
  const [thongBao, setThongBao] = useState<{ loai: "loi" | "ok"; noiDung: string } | null>(null);
  const [dangGui, setDangGui] = useState(false);

  if (dangTai || !sanSang) return <div className="loading-screen">Đang tải…</div>;
  const chuCai = nguoiDung!.displayName.trim()[0]?.toUpperCase() ?? "?";

  const xuLyDoiMatKhau = async (e: FormEvent) => {
    e.preventDefault();
    setThongBao(null);
    setDangGui(true);
    try {
      const res = await fetch("/api/auth/change-password", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${layToken()}` },
        body: JSON.stringify({ oldPassword: matKhauCu, newPassword: matKhauMoi }),
      });
      const data = await res.json();
      if (!res.ok) {
        setThongBao({ loai: "loi", noiDung: data?.error?.message ?? "Đổi mật khẩu thất bại." });
        return;
      }
      setThongBao({ loai: "ok", noiDung: "Đổi mật khẩu thành công." });
      setMatKhauCu("");
      setMatKhauMoi("");
    } catch {
      setThongBao({ loai: "loi", noiDung: "Không thể kết nối tới máy chủ." });
    } finally {
      setDangGui(false);
    }
  };

  return (
    <div className="page">
      <SiteNavbar nguoiDung={nguoiDung!} active="tai-khoan" onDangXuat={dangXuat} />
      <main className="container">
        <div className="account-cover" />
        <div className="account-head">
          <div className="account-head__left">
            <div className="account-head__avatar">{chuCai}</div>
            <div>
              <h2>{nguoiDung!.displayName}</h2>
              <p>
                @{nguoiDung!.username} · {nguoiDung!.email}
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
              <button className="btn btn--danger-outline btn--block" style={{ marginTop: 10 }} onClick={dangXuat}>
                Đăng xuất
              </button>
            </div>
          </div>

          <div>
            <div className="panel">
              <h3>Chỉnh sửa hồ sơ</h3>
              <div className="field">
                <label>Tên hiển thị</label>
                <input defaultValue={nguoiDung!.displayName} disabled title="Chưa có API cập nhật hồ sơ" />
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
              {thongBao && (
                <div className={thongBao.loai === "ok" ? "success-banner" : "error-banner"}>{thongBao.noiDung}</div>
              )}
              <form onSubmit={xuLyDoiMatKhau}>
                <div className="field">
                  <label>Mật khẩu cũ</label>
                  <input type="password" value={matKhauCu} onChange={(e) => setMatKhauCu(e.target.value)} required />
                </div>
                <div className="field">
                  <label>Mật khẩu mới</label>
                  <input type="password" value={matKhauMoi} onChange={(e) => setMatKhauMoi(e.target.value)} required minLength={8} />
                </div>
                <button type="submit" className="btn btn--primary" disabled={dangGui}>
                  {dangGui ? "Đang lưu…" : "Đổi mật khẩu"}
                </button>
              </form>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
