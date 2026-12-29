"use client";

// Thanh điều hướng trên cùng dùng chung cho mọi trang phía User (Trang chủ, Truyện,
// Thể loại, Cộng đồng, Thư viện, Tài khoản...). Nhận "active" để biết đang tô đậm mục nào.
//
// Feature #10: the notification bell is now backed by the real notifications
// API instead of a hardcoded "3" badge — it opens a dropdown with a per-item
// delete button.
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { FiBell, FiChevronDown, FiMoon, FiSearch, FiSun, FiX } from "react-icons/fi";
import { getToken, type User } from "@/lib/clientAuth";
import { GENRE_OPTIONS } from "@/lib/mockStories";
import { getSiteTheme, setSiteTheme, type SiteTheme } from "@/lib/siteTheme";

export function ThemeToggle() {
  // Lazy-init = false để khớp với HTML do server render (tránh hydration
  // mismatch); giá trị thật được đồng bộ lại ngay trong useEffect bên dưới
  // (script inline trong <head> đã set data-theme trước khi paint rồi).
  const [theme, setThemeState] = useState<SiteTheme>("light");

  useEffect(() => {
    setThemeState(getSiteTheme());
  }, []);

  const toggle = () => {
    const next: SiteTheme = theme === "dark" ? "light" : "dark";
    setSiteTheme(next);
    setThemeState(next);
  };

  return (
    <button
      type="button"
      className="navbar__theme-toggle"
      onClick={toggle}
      aria-label={theme === "dark" ? "Chuyển sang giao diện sáng" : "Chuyển sang giao diện tối"}
      title={theme === "dark" ? "Giao diện sáng" : "Giao diện tối"}
    >
      {theme === "dark" ? <FiSun aria-hidden="true" /> : <FiMoon aria-hidden="true" />}
    </button>
  );
}

const NAV_LINKS = [
  { href: "/", label: "Trang chủ", key: "home" },
  { href: "/stories", label: "Truyện", key: "stories" },
  { href: "/genres", label: "Thể loại", key: "genres" },
  { href: "/community", label: "Cộng đồng", key: "community" },
  { href: "/library", label: "Thư viện", key: "library" },
];

// User-requested (3 ảnh tham khảo từ 1 trang đọc truyện khác): hiệu ứng
// dropdown nhiều cột khi hover vào "Truyện" / "Thể loại" / "Cộng đồng" trên
// navbar. Nội dung từng mục được suy ra từ đúng những tính năng StoryVerse đã
// có (sort/lọc ở trang Danh sách truyện, danh sách thể loại thật, các tab của
// trang Cộng đồng) — không bịa ra trang/chức năng chưa tồn tại.
interface DropdownColumn {
  heading: string;
  items: { label: string; href: string }[];
}

const STORIES_DROPDOWN: DropdownColumn[] = [
  {
    heading: "Danh sách",
    items: [
      { label: "Mới cập nhật", href: "/stories" },
      { label: "Truyện HOT", href: "/stories?sort=hot" },
      { label: "Hoàn thành", href: "/stories?status=Hoàn thành" },
      { label: "Phổ biến nhất", href: "/stories?sort=popular" },
    ],
  },
  {
    heading: "Nghe truyện",
    items: [{ label: "Truyện có Audio AI", href: "/stories?mode=audio" }],
  },
];

const COMMUNITY_DROPDOWN: DropdownColumn[] = [
  {
    heading: "Thảo luận",
    items: [
      { label: "Mới nhất", href: "/community" },
      { label: "Sôi nổi nhất", href: "/community#top-posts" },
      { label: "Bài đăng của tôi", href: "/community?tab=mine" },
    ],
  },
];

function NavDropdown({
  label,
  href,
  active,
  columns,
  className,
}: {
  label: string;
  href: string;
  active: boolean;
  columns: DropdownColumn[];
  className?: string;
}) {
  const [open, setOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement | null>(null);
  const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const openNow = () => {
    if (closeTimer.current) clearTimeout(closeTimer.current);
    setOpen(true);
  };
  // Trễ 1 chút khi đóng để chuột có thời gian di chuyển từ chữ xuống panel mà
  // không bị panel biến mất giữa chừng.
  const closeSoon = () => {
    closeTimer.current = setTimeout(() => setOpen(false), 150);
  };

  useEffect(() => {
    if (!open) return;
    const onClick = (e: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onClick);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onClick);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div className={`nav-dropdown ${className ?? ""}`} ref={wrapRef} onMouseEnter={openNow} onMouseLeave={closeSoon}>
      <Link href={href} className={active ? "active" : ""}>
        <span className="nav-dropdown__trigger" onClick={(e) => { if (open) { e.preventDefault(); setOpen(false); } }}>
          {label} <FiChevronDown aria-hidden="true" size={12} />
        </span>
      </Link>
      {open && (
        <div className="nav-dropdown__panel">
          {columns.map((col) => (
            <div className="nav-dropdown__col" key={col.heading || col.items[0]?.href}>
              {col.heading && <h5>{col.heading}</h5>}
              {col.items.map((it) => (
                <Link key={it.href} href={it.href} onClick={() => setOpen(false)}>
                  {it.label}
                </Link>
              ))}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function authHeaders(): HeadersInit {
  const token = getToken();
  return token ? { Authorization: `Bearer ${token}` } : {};
}

interface NotificationItem {
  id: string;
  message: string;
  link: string | null;
  isRead: boolean;
  createdAt: string;
}

function formatRelativeTime(iso: string): string {
  const diffMs = Date.now() - new Date(iso).getTime();
  const minutes = Math.floor(diffMs / 60000);
  if (minutes < 1) return "vừa xong";
  if (minutes < 60) return `${minutes} phút trước`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} giờ trước`;
  return `${Math.floor(hours / 24)} ngày trước`;
}

function NotificationBell() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<NotificationItem[] | null>(null);
  const [unreadCount, setUnreadCount] = useState(0);
  const wrapRef = useRef<HTMLDivElement | null>(null);

  const load = async () => {
    const res = await fetch("/api/notifications", { headers: authHeaders() });
    if (res.ok) {
      const data = await res.json();
      setItems(data.notifications);
      setUnreadCount(data.unreadCount);
    }
  };

  // Poll periodically so the unread badge updates even without opening the dropdown
  useEffect(() => {
    load();
    const id = setInterval(load, 30000);
    return () => clearInterval(id);
  }, []);

  // Close when clicking outside the dropdown
  useEffect(() => {
    if (!open) return;
    const onClick = (e: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, [open]);

  const toggleOpen = async () => {
    const next = !open;
    setOpen(next);
    if (next) {
      await load();
      if (unreadCount > 0) {
        fetch("/api/notifications/read-all", { method: "POST", headers: authHeaders() }).catch(() => {});
        setUnreadCount(0);
      }
    }
  };

  const deleteItem = async (id: string) => {
    setItems((prev) => prev?.filter((n) => n.id !== id) ?? null);
    await fetch(`/api/notifications/${id}`, { method: "DELETE", headers: authHeaders() }).catch(() => {});
  };

  return (
    <div className="notif-wrap" ref={wrapRef}>
      <button className="navbar__bell" onClick={toggleOpen} aria-label="Thông báo">
        <FiBell aria-hidden="true" />
        {unreadCount > 0 && <span className="dot">{unreadCount > 9 ? "9+" : unreadCount}</span>}
      </button>
      {open && (
        <div className="notif-dropdown">
          {items === null && <div className="notif-dropdown__empty">Đang tải…</div>}
          {items?.length === 0 && <div className="notif-dropdown__empty">Không có thông báo nào.</div>}
          {items?.map((n) => (
            <div className="notif-item" key={n.id}>
              {/* User-requested: click vào thông báo điều hướng tới đúng trang
                  (ví dụ /listen/...?chapter=N khi audio vừa tạo xong ngầm). Dùng
                  <button> thay vì bọc cả dòng trong <Link> để nút Xóa bên cạnh
                  vẫn bấm được độc lập (không bị nuốt sự kiện bởi link cha). */}
              <button
                type="button"
                className="notif-item__body"
                style={{ background: "none", border: "none", textAlign: "left", cursor: n.link ? "pointer" : "default", padding: 0 }}
                onClick={() => {
                  if (n.link) {
                    setOpen(false);
                    router.push(n.link);
                  }
                }}
              >
                <div>{n.message}</div>
                <div className="notif-item__time">{formatRelativeTime(n.createdAt)}</div>
              </button>
              <button className="notif-item__delete" onClick={() => deleteItem(n.id)} title="Xóa thông báo">
                <FiX aria-hidden="true" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export function SiteNavbar({
  user,
  active,
  onLogout,
}: {
  user: User;
  active: string;
  onLogout: () => void;
}) {
  const avatarInitial = user.displayName?.trim()?.[0]?.toUpperCase() ?? "?";

  // "Thể loại": chia đều GENRE_OPTIONS thành 3 cột cho đúng kiểu lưới nhiều
  // cột trong ảnh tham khảo, mỗi mục trỏ tới đúng trang Danh sách truyện đã
  // lọc sẵn theo thể loại đó (giống link ở trang /genres).
  const genreColumns: DropdownColumn[] = [0, 1, 2].map((col) => ({
    heading: "",
    items: GENRE_OPTIONS.filter((_, i) => i % 3 === col).map((g) => ({
      label: g,
      href: `/stories?genres=${encodeURIComponent(g)}`,
    })),
  }));

  return (
    <header className="navbar">
      <Link href="/" className="navbar__brand">
        <img src="/logo.svg" alt="StoryVerse" className="navbar__logo" />
        <span>StoryVerse</span>
      </Link>

      <nav className="navbar__links">
        {NAV_LINKS.map((m) => {
          if (m.key === "stories")
            return <NavDropdown key={m.key} label={m.label} href={m.href} active={m.key === active} columns={STORIES_DROPDOWN} />;
          if (m.key === "genres")
            return (
              <NavDropdown
                key={m.key}
                label={m.label}
                href={m.href}
                active={m.key === active}
                columns={genreColumns}
                className="nav-dropdown--genres"
              />
            );
          if (m.key === "community")
            return <NavDropdown key={m.key} label={m.label} href={m.href} active={m.key === active} columns={COMMUNITY_DROPDOWN} />;
          return (
            <Link key={m.key} href={m.href} className={m.key === active ? "active" : ""}>
              {m.label}
            </Link>
          );
        })}
      </nav>

      <div className="navbar__search">
        <FiSearch aria-hidden="true" /> Tìm truyện…
      </div>

      <div className="navbar__user">
        <ThemeToggle />
        <NotificationBell />
        <span className={`role-badge ${user.role === "ADMIN" ? "role-badge--admin" : "role-badge--user"}`}>
          {user.role === "ADMIN" ? "Admin" : "Member"}
        </span>
        <Link href="/account" className="avatar" title={user.displayName}>
          {avatarInitial}
        </Link>
        <span style={{ fontSize: 13.5, fontWeight: 600 }}>{user.displayName}</span>
        <button className="btn btn--ghost btn--sm" onClick={onLogout}>
          Đăng xuất
        </button>
      </div>
    </header>
  );
}
