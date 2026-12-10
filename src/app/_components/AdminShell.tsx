"use client";

// Khung giao diện dùng chung cho mọi trang Admin: sidebar tối bên trái + thanh trên cùng.
// Mỗi trang admin chỉ cần bọc nội dung của mình trong <AdminShell active="..." title="...">.
import Link from "next/link";
import type { NguoiDung } from "@/lib/clientAuth";

const NHOM_MENU = [
  {
    nhom: "Tổng quan",
    items: [{ key: "dashboard", href: "/admin", nhan: "Dashboard" }],
  },
  {
    nhom: "Nội dung truyện",
    items: [
      { key: "truyen", href: "/admin/truyen", nhan: "Truyện" },
      { key: "chuong", href: "/admin/chuong", nhan: "Chương" },
      { key: "the-loai", href: "/admin/the-loai", nhan: "Thể loại" },
      { key: "audio", href: "/admin/audio", nhan: "Audio AI" },
      { key: "cong-dong", href: "/admin/cong-dong", nhan: "Duyệt cộng đồng" },
    ],
  },
  {
    nhom: "Người dùng",
    items: [{ key: "nguoi-dung", href: "/admin/nguoi-dung", nhan: "Người dùng" }],
  },
  {
    nhom: "Hệ thống",
    items: [{ key: "nhat-ky", href: "/admin/nhat-ky", nhan: "Nhật ký Admin" }],
  },
];

export function AdminShell({
  active,
  title,
  nguoiDung,
  onDangXuat,
  children,
}: {
  active: string;
  title: string;
  nguoiDung: NguoiDung;
  onDangXuat: () => void;
  children: React.ReactNode;
}) {
  return (
    <div className="admin-shell">
      <aside className="admin-sidebar">
        <div className="admin-sidebar__brand">
          <img src="/logo.svg" alt="" />
          <div>
            TruyệnAI
            <small>Quản trị hệ thống</small>
          </div>
        </div>

        {NHOM_MENU.map((nhom) => (
          <div key={nhom.nhom}>
            <div className="admin-sidebar__section">{nhom.nhom}</div>
            {nhom.items.map((item) => (
              <Link
                key={item.key}
                href={item.href}
                className={`admin-sidebar__link ${item.key === active ? "active" : ""}`}
              >
                {item.nhan}
              </Link>
            ))}
          </div>
        ))}

        <div className="admin-sidebar__footer">
          {nguoiDung.displayName} ·{" "}
          <button
            onClick={onDangXuat}
            className="link"
            style={{ color: "inherit", background: "none", border: "none", cursor: "pointer", padding: 0 }}
          >
            Đăng xuất
          </button>
        </div>
      </aside>

      <div className="admin-main">
        <header className="admin-topbar">
          <h1>{title}</h1>
          <div className="admin-topbar__right">
            <div className="admin-search">🔍 Tìm kiếm nhanh…</div>
            <span className="navbar__bell">
              🔔<span className="dot">5</span>
            </span>
            <div className="avatar" style={{ background: "#f59e0b" }}>
              {nguoiDung.displayName?.trim()?.[0]?.toUpperCase() ?? "A"}
            </div>
            <strong style={{ fontSize: 13.5 }}>Admin</strong>
          </div>
        </header>
        <div className="admin-content">{children}</div>
      </div>
    </div>
  );
}
