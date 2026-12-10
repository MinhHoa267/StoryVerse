"use client";

// Thanh điều hướng trên cùng dùng chung cho mọi trang phía User (Trang chủ, Truyện,
// Thể loại, Cộng đồng, Thư viện, Tài khoản...). Nhận "active" để biết đang tô đậm mục nào.
import Link from "next/link";
import type { NguoiDung } from "@/lib/clientAuth";

const MUC_DIEU_HUONG = [
  { href: "/", nhan: "Trang chủ", key: "trang-chu" },
  { href: "/truyen", nhan: "Truyện", key: "truyen" },
  { href: "/the-loai", nhan: "Thể loại", key: "the-loai" },
  { href: "/cong-dong", nhan: "Cộng đồng", key: "cong-dong" },
  { href: "/thu-vien", nhan: "Thư viện", key: "thu-vien" },
];

export function SiteNavbar({
  nguoiDung,
  active,
  onDangXuat,
}: {
  nguoiDung: NguoiDung;
  active: string;
  onDangXuat: () => void;
}) {
  const chuCaiDau = nguoiDung.displayName?.trim()?.[0]?.toUpperCase() ?? "?";

  return (
    <header className="navbar">
      <Link href="/" className="navbar__brand">
        <img src="/logo.svg" alt="Truyện AI" className="navbar__logo" />
        <span>TruyệnAI</span>
      </Link>

      <nav className="navbar__links">
        {MUC_DIEU_HUONG.map((m) => (
          <Link key={m.key} href={m.href} className={m.key === active ? "active" : ""}>
            {m.nhan}
          </Link>
        ))}
      </nav>

      <div className="navbar__search">🔍 Tìm truyện…</div>

      <div className="navbar__user">
        <span className="navbar__bell">
          🔔<span className="dot">3</span>
        </span>
        <span className={`role-badge ${nguoiDung.role === "ADMIN" ? "role-badge--admin" : "role-badge--user"}`}>
          {nguoiDung.role === "ADMIN" ? "Admin" : "Member"}
        </span>
        <Link href="/tai-khoan" className="avatar" title={nguoiDung.displayName}>
          {chuCaiDau}
        </Link>
        <span style={{ fontSize: 13.5, fontWeight: 600 }}>{nguoiDung.displayName}</span>
        <button className="btn btn--ghost btn--sm" onClick={onDangXuat}>
          Đăng xuất
        </button>
      </div>
    </header>
  );
}
