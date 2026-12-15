// POST /api/auth/logout  →  U-03 Đăng xuất (User, Admin)
import { withAuth } from "@/lib/guard"; // Bọc route cần đăng nhập
import { sendJson } from "@/lib/http"; // Trả JSON
import { logout } from "@/lib/services/authService"; // Logic đăng xuất

// Route được bảo vệ: phải gửi Bearer token hợp lệ mới vào được hàm bên trong
export const POST = withAuth(async (_req, { auth }) => {
  // Thu hồi phiên đăng nhập hiện tại (auth.sessionId lấy từ token)
  await logout(auth.sessionId);
  // Báo thành công
  return sendJson({ message: "Đăng xuất thành công" });
}, { roles: ["USER", "ADMIN"] }); // Chỉ USER hoặc ADMIN được gọi
