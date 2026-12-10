// POST /api/auth/forgot-password  →  U-05 Đặt lại mật khẩu (bước 1: yêu cầu gửi email)
import { tuyenCongKhai, traJson, docJson } from "@/lib/http"; // Tiện ích HTTP
import { quenMatKhau } from "@/lib/services/authService"; // Logic quên mật khẩu
import { forgotPasswordSchema, kiemTraDuLieu } from "@/lib/validation"; // Khuôn dữ liệu

// Route công khai vì người quên mật khẩu thì không đăng nhập được
export const POST = tuyenCongKhai(async (req) => {
  // Lấy email từ body (đã kiểm tra định dạng)
  const { email } = kiemTraDuLieu(forgotPasswordSchema, await docJson(req));
  // Tạo token + gửi email (r có thể chứa devResetToken khi chạy dev)
  const r = await quenMatKhau(email);
  // Luôn trả cùng một thông báo dù email có tồn tại hay không (chống dò email)
  return traJson({ message: "Nếu email tồn tại, liên kết đặt lại mật khẩu đã được gửi", ...r });
});
