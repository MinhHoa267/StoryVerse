// GET /api/admin/users/:id  →  AD-06 Chi tiết một tài khoản (không có mật khẩu) - chỉ Admin
// Thư mục tên "[id]" là cú pháp của Next.js: phần đó của URL là tham số động (params.id)
import { baoVeBangXacThuc } from "@/lib/guard"; // Bọc route cần đăng nhập + phân quyền
import { traJson } from "@/lib/http"; // Trả JSON
import { layChiTiet } from "@/lib/services/adminUserService"; // Logic xem chi tiết

// <{ id: string }> khai báo kiểu của tham số URL
export const GET = baoVeBangXacThuc<{ id: string }>(async (_req, { params }) => traJson({ user: await layChiTiet(params.id) }), {
  roles: ["ADMIN"], // Chỉ ADMIN được gọi
});
