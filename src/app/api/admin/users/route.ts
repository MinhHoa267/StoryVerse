// GET /api/admin/users  →  AD-06 Danh sách người dùng + tìm kiếm + lọc + phân trang (chỉ Admin)
import { withAuth } from "@/lib/guard"; // Bọc route cần đăng nhập + phân quyền
import { sendJson } from "@/lib/http"; // Trả JSON
import { listUsers } from "@/lib/services/adminUserService"; // Logic lấy danh sách
import { listUsersQuerySchema, validateData } from "@/lib/validation"; // Khuôn tham số truy vấn

export const GET = withAuth(async (req) => {
  // Lấy tham số sau dấu ? trên URL (q, role, status, page, pageSize) rồi kiểm tra
  const query = validateData(listUsersQuerySchema, Object.fromEntries(new URL(req.url).searchParams));
  // Trả danh sách đã phân trang
  return sendJson(await listUsers(query));
}, { roles: ["ADMIN"] }); // Chỉ ADMIN được gọi (USER sẽ bị 403)
