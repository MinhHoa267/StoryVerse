// GET /api/auth/me  →  Xem thông tin của chính mình (User, Admin)
import { baoVeBangXacThuc } from "@/lib/guard"; // Bọc route cần đăng nhập
import { traJson } from "@/lib/http"; // Trả JSON

// Sau khi qua kiểm tra, "auth.user" đã là thông tin người gọi nên chỉ cần trả ra
export const GET = baoVeBangXacThuc(async (_req, { auth }) => traJson({ user: auth.user }), {
  roles: ["USER", "ADMIN"], // Chỉ USER hoặc ADMIN được gọi
});
