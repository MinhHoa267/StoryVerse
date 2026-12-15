// Tiện ích dùng chung ở phía trình duyệt (client components) để biết ai đang đăng nhập.
// Dùng lại cho mọi trang user (Trang chủ, Thư viện, Cộng đồng, Tài khoản...) thay vì
// phải viết lại logic đọc token + gọi /api/auth/me ở từng trang.
"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

export interface User {
  id: string;
  email: string;
  username: string;
  displayName: string;
  role: "USER" | "ADMIN";
  isLocked: boolean;
}

// Khóa dùng để lưu access token vào localStorage của trình duyệt
export const TOKEN_STORAGE_KEY = "truyenai_access_token";

export function getToken(): string | null {
  if (typeof window === "undefined") return null; // Next.js có render ở server, lúc đó chưa có localStorage
  return localStorage.getItem(TOKEN_STORAGE_KEY);
}

// Hook: trả về trạng thái đăng nhập hiện tại + hàm đăng xuất.
// loading = true trong lúc đang kiểm tra token lần đầu (tránh nháy màn hình).
export function useUser() {
  const [loading, setDangTai] = useState(true);
  const [user, setUser] = useState<User | null>(null);

  useEffect(() => {
    const checkAuth = async () => {
      const token = getToken();
      if (!token) {
        setDangTai(false);
        return;
      }
      try {
        const res = await fetch("/api/auth/me", { headers: { Authorization: `Bearer ${token}` } });
        if (res.ok) {
          const data = await res.json();
          setUser(data.user);
        } else {
          localStorage.removeItem(TOKEN_STORAGE_KEY);
        }
      } catch {
        // Mất mạng / server chưa chạy -> coi như chưa đăng nhập, không chặn giao diện
      } finally {
        setDangTai(false);
      }
    };
    checkAuth();
  }, []);

  const logout = async () => {
    const token = getToken();
    try {
      await fetch("/api/auth/logout", { method: "POST", headers: { Authorization: `Bearer ${token}` } });
    } catch {
      // Dù lỗi mạng vẫn cứ đăng xuất ở phía trình duyệt
    }
    localStorage.removeItem(TOKEN_STORAGE_KEY);
    setUser(null);
  };

  return { loading, user, setUser, logout };
}

// Hook dùng ở các trang BẮT BUỘC phải đăng nhập mới xem được (Thư viện, Cộng đồng,
// Tài khoản, toàn bộ trang /admin/*...). Tự động điều hướng về trang chủ nếu chưa đăng
// nhập, hoặc nếu trang yêu cầu quyền Admin mà người dùng không phải Admin.
// "ready" chỉ true khi đã qua hết kiểm tra -> trang mới nên render nội dung thật.
export function useRequireAuth(adminOnly = false) {
  const { loading, user, logout } = useUser();
  const router = useRouter();

  useEffect(() => {
    if (loading) return; // còn đang kiểm tra, chưa biết kết quả
    if (!user) {
      router.replace("/"); // chưa đăng nhập -> về trang đăng nhập
      return;
    }
    if (adminOnly && user.role !== "ADMIN") {
      router.replace("/"); // không phải Admin -> không cho vào trang quản trị
    }
  }, [loading, user, adminOnly, router]);

  const ready = !loading && !!user && (!adminOnly || user.role === "ADMIN");
  return { loading, user, logout, ready };
}
