// PATCH /api/admin/users/:id/status  →  AD-06 Khóa / mở khóa tài khoản (chỉ Admin)
import { withAuth } from "@/lib/guard"; // Bọc route cần đăng nhập + phân quyền
import { sendJson, readJson } from "@/lib/http"; // Tiện ích HTTP
import { lockOrUnlock } from "@/lib/services/adminUserService"; // Logic khóa/mở khóa
import { changeStatusSchema, validateData } from "@/lib/validation"; // Khuôn dữ liệu

export const PATCH = withAuth<{ id: string }>(async (req, { auth, params }) => {
  // Lấy trạng thái khóa (true/false) và lý do từ body (khóa thì bắt buộc có lý do)
  const { locked, reason } = validateData(changeStatusSchema, await readJson(req));
  // auth.user.id = Admin đang thao tác; params.id = người bị khóa/mở khóa
  return sendJson({ user: await lockOrUnlock(auth.user.id, params.id, locked, reason) });
}, { roles: ["ADMIN"] }); // Chỉ ADMIN được gọi
