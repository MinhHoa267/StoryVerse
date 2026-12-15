// POST /api/auth/refresh  →  Ghi nhớ đăng nhập: đổi refresh token lấy access token mới
import { publicRoute, sendJson, readJson } from "@/lib/http"; // Tiện ích HTTP
import { refreshAccessToken } from "@/lib/services/authService"; // Logic làm mới token
import { validateData, refreshSchema } from "@/lib/validation"; // Khuôn dữ liệu

// Route công khai vì lúc này access token đã hết hạn, client chỉ còn refresh token
export const POST = publicRoute(async (req) => {
  // Lấy refreshToken từ body (đã kiểm tra)
  const { refreshToken } = validateData(refreshSchema, await readJson(req));
  // Trả access token mới + refresh token mới
  return sendJson(await refreshAccessToken(refreshToken));
});
