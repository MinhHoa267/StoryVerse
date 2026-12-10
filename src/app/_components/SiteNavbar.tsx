"use client";

// Thanh điều hướng trên cùng dùng chung cho mọi trang phía User (Trang chủ, Truyện,
// Thể loại, Cộng đồng, Thư viện, Tài khoản...). Nhận "active" để biết đang tô đậm mục nào.
//
// Feature #10: the notification bell is now backed by the real notifications
// API instead of a hardcoded "3" badge — it opens a dropdown with a per-item
// delete button.
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { layToken, type NguoiDung } from "@/lib/clientAuth";

const MUC_DIEU_HUONG = [
  { href: "/", nhan: "Trang chủ", key: "trang-chu" },
  { href: "/truyen", nhan: "Truyện", key: "truyen" },
  { href: "/the-loai", nhan: "Thể loại", key: "the-loai" },
  { href: "/cong-dong", nhan: "Cộng đồng", key: "cong-dong" },
  { href: "/thu-vien", nhan: "Thư viện", key: "thu-vien" },
];

function authHeaders(): HeadersInit {
  const token = layToken();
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
        🔔{unreadCount > 0 && <span className="dot">{unreadCount > 9 ? "9+" : unreadCount}</span>}
      </button>
      {open && (
        <div className="notif-dropdown">
          {items === null && <div className="notif-dropdown__empty">Đang tải…</div>}
          {items?.length === 0 && <div className="notif-dropdown__empty">Không có thông báo nào.</div>}
          {items?.map((n) => (
            <div className="notif-item" key={n.id}>
              <div className="notif-item__body">
                <div>{n.message}</div>
                <div className="notif-item__time">{formatRelativeTime(n.createdAt)}</div>
              </div>
              <button className="notif-item__delete" onClick={() => deleteItem(n.id)} title="Xóa thông báo">
                ×
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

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
        <NotificationBell />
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
