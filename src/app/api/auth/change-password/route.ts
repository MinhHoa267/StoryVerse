// POST /api/auth/change-password  →  U-04 Đổi mật khẩu (User, Admin)
import { withAuth } from "@/lib/guard"; // Bọc route cần đăng nhập
import { sendJson, readJson } from "@/lib/http"; // Tiện ích HTTP
import { changePassword } from "@/lib/services/authService"; // Logic đổi mật khẩu
import { changePasswordSchema, validateData } from "@/lib/validation"; // Khuôn dữ liệu

// Phải đăng nhập mới đổi được mật khẩu
export const POST = withAuth(async (req, { auth }) => {
  // Lấy mật khẩu cũ và mới từ body (đã kiểm tra độ mạnh)
  const { oldPassword, newPassword } = validateData(changePasswordSchema, await readJson(req));
  // Đổi mật khẩu cho người đang đăng nhập, giữ lại phiên hiện tại
  await changePassword(auth.user.id, auth.sessionId, oldPassword, newPassword);
  // Báo thành công
  return sendJson({ message: "Đổi mật khẩu thành công" });
}, { roles: ["USER", "ADMIN"] }); // Chỉ USER hoặc ADMIN được gọi
