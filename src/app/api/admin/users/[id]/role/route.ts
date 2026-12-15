// PATCH /api/admin/users/:id/role  →  AD-06 Phân quyền vai trò User/Admin (chỉ Admin)
import { withAuth } from "@/lib/guard"; // Bọc route cần đăng nhập + phân quyền
import { sendJson, readJson } from "@/lib/http"; // Tiện ích HTTP
import { changeRole } from "@/lib/services/adminUserService"; // Logic đổi vai trò
import { changeRoleSchema, validateData } from "@/lib/validation"; // Khuôn dữ liệu

export const PATCH = withAuth<{ id: string }>(async (req, { auth, params }) => {
  // Lấy vai trò mới và lý do từ body (đã kiểm tra)
  const { role, reason } = validateData(changeRoleSchema, await readJson(req));
  // auth.user.id = Admin đang thao tác; params.id = người bị đổi vai trò
  return sendJson({ user: await changeRole(auth.user.id, params.id, role, reason) });
}, { roles: ["ADMIN"] }); // Chỉ ADMIN được gọi
