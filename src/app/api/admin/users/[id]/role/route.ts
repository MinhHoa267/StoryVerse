// PATCH /api/admin/users/:id/role  →  AD-06 Phân quyền vai trò User/Admin (chỉ Admin)
import { baoVeBangXacThuc } from "@/lib/guard"; // Bọc route cần đăng nhập + phân quyền
import { traJson, docJson } from "@/lib/http"; // Tiện ích HTTP
import { doiVaiTro } from "@/lib/services/adminUserService"; // Logic đổi vai trò
import { changeRoleSchema, kiemTraDuLieu } from "@/lib/validation"; // Khuôn dữ liệu

export const PATCH = baoVeBangXacThuc<{ id: string }>(async (req, { auth, params }) => {
  // Lấy vai trò mới và lý do từ body (đã kiểm tra)
  const { role, reason } = kiemTraDuLieu(changeRoleSchema, await docJson(req));
  // auth.user.id = Admin đang thao tác; params.id = người bị đổi vai trò
  return traJson({ user: await doiVaiTro(auth.user.id, params.id, role, reason) });
}, { roles: ["ADMIN"] }); // Chỉ ADMIN được gọi
