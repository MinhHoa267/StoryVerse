"use client";

// Khung giao diện dùng chung cho mọi trang Admin: sidebar tối bên trái + thanh trên cùng.
// Mỗi trang admin chỉ cần bọc nội dung của mình trong <AdminShell active="..." title="...">.
import Link from "next/link";
import { FiBell, FiChevronLeft, FiSearch } from "react-icons/fi";
import type { User } from "@/lib/clientAuth";
import { ThemeToggle } from "./SiteNavbar";

const MENU_GROUPS = [
  {
    group: "Tổng quan",
    items: [{ key: "dashboard", href: "/admin", label: "Dashboard" }],
  },
  {
    group: "Nội dung truyện",
    items: [
      { key: "stories", href: "/admin/stories", label: "Truyện" },
      { key: "chapter", href: "/admin/chapters", label: "Chương" },
      { key: "genres", href: "/admin/genres", label: "Thể loại" },
      { key: "audio", href: "/admin/audio", label: "Audio AI" },
      { key: "community", href: "/admin/community", label: "Duyệt cộng đồng" },
    ],
  },
  {
    group: "Người dùng",
    items: [{ key: "users", href: "/admin/users", label: "Người dùng" }],
  },
  {
    group: "Hệ thống",
    items: [{ key: "logs", href: "/admin/logs", label: "Nhật ký Admin" }],
  },
];

export function AdminShell({
  active,
  title,
  user,
  onLogout,
  children,
}: {
  active: string;
  title: string;
  user: User;
  onLogout: () => void;
  children: React.ReactNode;
}) {
  return (
    <div className="admin-shell">
      <aside className="admin-sidebar">
        <div className="admin-sidebar__brand">
          <img src="/logo.svg" alt="" />
          <div>
            StoryVerse
            <small>Quản trị hệ thống</small>
          </div>
        </div>

        <Link href="/" className="admin-sidebar__back">
          <FiChevronLeft aria-hidden="true" /> Về trang chủ
        </Link>

        {MENU_GROUPS.map((group) => (
          <div key={group.group}>
            <div className="admin-sidebar__section">{group.group}</div>
            {group.items.map((item) => (
              <Link
                key={item.key}
                href={item.href}
                className={`admin-sidebar__link ${item.key === active ? "active" : ""}`}
              >
                {item.label}
              </Link>
            ))}
          </div>
        ))}

        <div className="admin-sidebar__footer">
          {user.displayName} ·{" "}
          <button
            onClick={onLogout}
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
            <div className="admin-search">
              <FiSearch aria-hidden="true" /> Tìm kiếm nhanh…
            </div>
            <ThemeToggle />
            <span className="navbar__bell">
              <FiBell aria-hidden="true" />
              <span className="dot">5</span>
            </span>
            <div className="avatar" style={{ background: "#f59e0b" }}>
              {user.displayName?.trim()?.[0]?.toUpperCase() ?? "A"}
            </div>
            <strong style={{ fontSize: 13.5 }}>Admin</strong>
          </div>
        </header>
        <div className="admin-content">{children}</div>
      </div>
    </div>
  );
}
