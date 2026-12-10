// PATCH /api/admin/users/:id/status  →  AD-06 Khóa / mở khóa tài khoản (chỉ Admin)
import { baoVeBangXacThuc } from "@/lib/guard"; // Bọc route cần đăng nhập + phân quyền
import { traJson, docJson } from "@/lib/http"; // Tiện ích HTTP
import { khoaHoacMoKhoa } from "@/lib/services/adminUserService"; // Logic khóa/mở khóa
import { changeStatusSchema, kiemTraDuLieu } from "@/lib/validation"; // Khuôn dữ liệu

export const PATCH = baoVeBangXacThuc<{ id: string }>(async (req, { auth, params }) => {
  // Lấy trạng thái khóa (true/false) và lý do từ body (khóa thì bắt buộc có lý do)
  const { locked, reason } = kiemTraDuLieu(changeStatusSchema, await docJson(req));
  // auth.user.id = Admin đang thao tác; params.id = người bị khóa/mở khóa
  return traJson({ user: await khoaHoacMoKhoa(auth.user.id, params.id, locked, reason) });
}, { roles: ["ADMIN"] }); // Chỉ ADMIN được gọi
