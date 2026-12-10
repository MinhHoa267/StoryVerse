// POST /api/auth/reset-password  →  U-05 Đặt lại mật khẩu (bước 2: đặt mật khẩu mới bằng token trong email)
import { tuyenCongKhai, traJson, docJson } from "@/lib/http"; // Tiện ích HTTP
import { datLaiMatKhau } from "@/lib/services/authService"; // Logic đặt lại mật khẩu
import { kiemTraDuLieu, resetPasswordSchema } from "@/lib/validation"; // Khuôn dữ liệu

// Route công khai (người dùng chưa đăng nhập, chỉ có token từ email)
export const POST = tuyenCongKhai(async (req) => {
  // Lấy token và mật khẩu mới từ body (đã kiểm tra)
  const { token, newPassword } = kiemTraDuLieu(resetPasswordSchema, await docJson(req));
  // Đặt lại mật khẩu (token sai/hết hạn -> báo lỗi 400)
  await datLaiMatKhau(token, newPassword);
  // Báo thành công, yêu cầu đăng nhập lại
  return traJson({ message: "Đặt lại mật khẩu thành công. Vui lòng đăng nhập lại." });
});
