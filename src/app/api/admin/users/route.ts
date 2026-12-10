// GET /api/admin/users  →  AD-06 Danh sách người dùng + tìm kiếm + lọc + phân trang (chỉ Admin)
import { baoVeBangXacThuc } from "@/lib/guard"; // Bọc route cần đăng nhập + phân quyền
import { traJson } from "@/lib/http"; // Trả JSON
import { layDanhSach } from "@/lib/services/adminUserService"; // Logic lấy danh sách
import { listUsersQuerySchema, kiemTraDuLieu } from "@/lib/validation"; // Khuôn tham số truy vấn

export const GET = baoVeBangXacThuc(async (req) => {
  // Lấy tham số sau dấu ? trên URL (q, role, status, page, pageSize) rồi kiểm tra
  const query = kiemTraDuLieu(listUsersQuerySchema, Object.fromEntries(new URL(req.url).searchParams));
  // Trả danh sách đã phân trang
  return traJson(await layDanhSach(query));
}, { roles: ["ADMIN"] }); // Chỉ ADMIN được gọi (USER sẽ bị 403)
