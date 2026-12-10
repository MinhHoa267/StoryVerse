// POST /api/auth/refresh  →  Ghi nhớ đăng nhập: đổi refresh token lấy access token mới
import { tuyenCongKhai, traJson, docJson } from "@/lib/http"; // Tiện ích HTTP
import { lamMoiToken } from "@/lib/services/authService"; // Logic làm mới token
import { kiemTraDuLieu, refreshSchema } from "@/lib/validation"; // Khuôn dữ liệu

// Route công khai vì lúc này access token đã hết hạn, client chỉ còn refresh token
export const POST = tuyenCongKhai(async (req) => {
  // Lấy refreshToken từ body (đã kiểm tra)
  const { refreshToken } = kiemTraDuLieu(refreshSchema, await docJson(req));
  // Trả access token mới + refresh token mới
  return traJson(await lamMoiToken(refreshToken));
});
