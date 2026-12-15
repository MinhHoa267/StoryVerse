// POST /api/auth/reset-password  →  U-05 Đặt lại mật khẩu (bước 2: đặt mật khẩu mới bằng token trong email)
import { publicRoute, sendJson, readJson } from "@/lib/http"; // Tiện ích HTTP
import { resetPassword } from "@/lib/services/authService"; // Logic đặt lại mật khẩu
import { validateData, resetPasswordSchema } from "@/lib/validation"; // Khuôn dữ liệu

// Route công khai (người dùng chưa đăng nhập, chỉ có token từ email)
export const POST = publicRoute(async (req) => {
  // Lấy token và mật khẩu mới từ body (đã kiểm tra)
  const { token, newPassword } = validateData(resetPasswordSchema, await readJson(req));
  // Đặt lại mật khẩu (token sai/hết hạn -> báo lỗi 400)
  await resetPassword(token, newPassword);
  // Báo thành công, yêu cầu đăng nhập lại
  return sendJson({ message: "Đặt lại mật khẩu thành công. Vui lòng đăng nhập lại." });
});
