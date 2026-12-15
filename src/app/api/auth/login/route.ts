// POST /api/auth/login  →  U-02 Đăng nhập (User, Admin)
import { publicRoute, sendJson, readJson } from "@/lib/http"; // Tiện ích HTTP
import { login } from "@/lib/services/authService"; // Logic đăng nhập
import { loginSchema, validateData } from "@/lib/validation"; // Khuôn dữ liệu đăng nhập

// Route công khai: người chưa đăng nhập mới cần gọi nó nên không kiểm tra token
export const POST = publicRoute(async (req) => {
  // Đọc và kiểm tra body (identifier, password, rememberMe)
  const input = validateData(loginSchema, await readJson(req));
  // Đăng nhập đúng -> trả token (mã 200)
  return sendJson(await login(input));
});
