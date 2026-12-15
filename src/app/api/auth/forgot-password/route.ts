// POST /api/auth/forgot-password  →  U-05 Đặt lại mật khẩu (bước 1: yêu cầu gửi email)
import { publicRoute, sendJson, readJson } from "@/lib/http"; // Tiện ích HTTP
import { forgotPassword } from "@/lib/services/authService"; // Logic quên mật khẩu
import { forgotPasswordSchema, validateData } from "@/lib/validation"; // Khuôn dữ liệu

// Route công khai vì người quên mật khẩu thì không đăng nhập được
export const POST = publicRoute(async (req) => {
  // Lấy email từ body (đã kiểm tra định dạng)
  const { email } = validateData(forgotPasswordSchema, await readJson(req));
  // Tạo token + gửi email (r có thể chứa devResetToken khi chạy dev)
  const r = await forgotPassword(email);
  // Luôn trả cùng một thông báo dù email có tồn tại hay không (chống dò email)
  return sendJson({ message: "Nếu email tồn tại, liên kết đặt lại mật khẩu đã được gửi", ...r });
});
