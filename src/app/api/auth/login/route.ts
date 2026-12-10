// POST /api/auth/login  →  U-02 Đăng nhập (User, Admin)
import { tuyenCongKhai, traJson, docJson } from "@/lib/http"; // Tiện ích HTTP
import { dangNhap } from "@/lib/services/authService"; // Logic đăng nhập
import { loginSchema, kiemTraDuLieu } from "@/lib/validation"; // Khuôn dữ liệu đăng nhập

// Route công khai: người chưa đăng nhập mới cần gọi nó nên không kiểm tra token
export const POST = tuyenCongKhai(async (req) => {
  // Đọc và kiểm tra body (identifier, password, rememberMe)
  const input = kiemTraDuLieu(loginSchema, await docJson(req));
  // Đăng nhập đúng -> trả token (mã 200)
  return traJson(await dangNhap(input));
});
