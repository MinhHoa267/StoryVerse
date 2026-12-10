// Tiện ích dùng chung ở phía trình duyệt (client components) để biết ai đang đăng nhập.
// Dùng lại cho mọi trang user (Trang chủ, Thư viện, Cộng đồng, Tài khoản...) thay vì
// phải viết lại logic đọc token + gọi /api/auth/me ở từng trang.
"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

export interface NguoiDung {
  id: string;
  email: string;
  username: string;
  displayName: string;
  role: "USER" | "ADMIN";
  isLocked: boolean;
}

// Khóa dùng để lưu access token vào localStorage của trình duyệt
export const KHOA_LUU_TOKEN = "truyenai_access_token";

export function layToken(): string | null {
  if (typeof window === "undefined") return null; // Next.js có render ở server, lúc đó chưa có localStorage
  return localStorage.getItem(KHOA_LUU_TOKEN);
}

// Hook: trả về trạng thái đăng nhập hiện tại + hàm đăng xuất.
// dangTai = true trong lúc đang kiểm tra token lần đầu (tránh nháy màn hình).
export function useNguoiDung() {
  const [dangTai, setDangTai] = useState(true);
  const [nguoiDung, setNguoiDung] = useState<NguoiDung | null>(null);

  useEffect(() => {
    const kiemTra = async () => {
      const token = layToken();
      if (!token) {
        setDangTai(false);
        return;
      }
      try {
        const res = await fetch("/api/auth/me", { headers: { Authorization: `Bearer ${token}` } });
        if (res.ok) {
          const data = await res.json();
          setNguoiDung(data.user);
        } else {
          localStorage.removeItem(KHOA_LUU_TOKEN);
        }
      } catch {
        // Mất mạng / server chưa chạy -> coi như chưa đăng nhập, không chặn giao diện
      } finally {
        setDangTai(false);
      }
    };
    kiemTra();
  }, []);

  const dangXuat = async () => {
    const token = layToken();
    try {
      await fetch("/api/auth/logout", { method: "POST", headers: { Authorization: `Bearer ${token}` } });
    } catch {
      // Dù lỗi mạng vẫn cứ đăng xuất ở phía trình duyệt
    }
    localStorage.removeItem(KHOA_LUU_TOKEN);
    setNguoiDung(null);
  };

  return { dangTai, nguoiDung, setNguoiDung, dangXuat };
}

// Hook dùng ở các trang BẮT BUỘC phải đăng nhập mới xem được (Thư viện, Cộng đồng,
// Tài khoản, toàn bộ trang /admin/*...). Tự động điều hướng về trang chủ nếu chưa đăng
// nhập, hoặc nếu trang yêu cầu quyền Admin mà người dùng không phải Admin.
// "sanSang" chỉ true khi đã qua hết kiểm tra -> trang mới nên render nội dung thật.
export function useYeuCauDangNhap(chiDanhChoAdmin = false) {
  const { dangTai, nguoiDung, dangXuat } = useNguoiDung();
  const router = useRouter();

  useEffect(() => {
    if (dangTai) return; // còn đang kiểm tra, chưa biết kết quả
    if (!nguoiDung) {
      router.replace("/"); // chưa đăng nhập -> về trang đăng nhập
      return;
    }
    if (chiDanhChoAdmin && nguoiDung.role !== "ADMIN") {
      router.replace("/"); // không phải Admin -> không cho vào trang quản trị
    }
  }, [dangTai, nguoiDung, chiDanhChoAdmin, router]);

  const sanSang = !dangTai && !!nguoiDung && (!chiDanhChoAdmin || nguoiDung.role === "ADMIN");
  return { dangTai, nguoiDung, dangXuat, sanSang };
}
