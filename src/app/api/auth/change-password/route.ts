// POST /api/auth/change-password  →  U-04 Đổi mật khẩu (User, Admin)
import { baoVeBangXacThuc } from "@/lib/guard"; // Bọc route cần đăng nhập
import { traJson, docJson } from "@/lib/http"; // Tiện ích HTTP
import { doiMatKhau } from "@/lib/services/authService"; // Logic đổi mật khẩu
import { changePasswordSchema, kiemTraDuLieu } from "@/lib/validation"; // Khuôn dữ liệu

// Phải đăng nhập mới đổi được mật khẩu
export const POST = baoVeBangXacThuc(async (req, { auth }) => {
  // Lấy mật khẩu cũ và mới từ body (đã kiểm tra độ mạnh)
  const { oldPassword, newPassword } = kiemTraDuLieu(changePasswordSchema, await docJson(req));
  // Đổi mật khẩu cho người đang đăng nhập, giữ lại phiên hiện tại
  await doiMatKhau(auth.user.id, auth.sessionId, oldPassword, newPassword);
  // Báo thành công
  return traJson({ message: "Đổi mật khẩu thành công" });
}, { roles: ["USER", "ADMIN"] }); // Chỉ USER hoặc ADMIN được gọi
