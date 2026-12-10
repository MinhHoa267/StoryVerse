// ===== Dịch vụ quản lý người dùng dành cho Admin (AD-06) =====
import { layCoSoDuLieu } from "../db"; // Lấy kết nối để mở transaction (giaoDich)
import { AppError, loiKhongTimThay } from "../errors"; // Lỗi nghiệp vụ
import type { Role } from "../rbac"; // Kiểu vai trò
import { ghiNhatKyQuanTri } from "../repositories/audit"; // Ghi nhật ký Admin
import * as sessions from "../repositories/sessions"; // Bảng phiên
import * as users from "../repositories/users"; // Bảng người dùng

// Lấy danh sách người dùng (có tìm kiếm, lọc, phân trang)
export async function layDanhSach(f: users.ListFilter) {
  // Lấy các dòng của trang hiện tại + tổng số dòng
  const { rows, total } = await users.layDanhSachNguoiDung(f);
  return {
    // Bỏ mật khẩu khỏi từng người dùng
    items: rows.map(users.chuyenSangNguoiDungCongKhai),
    page: f.page,
    pageSize: f.pageSize,
    total,
    // Tổng số trang (ít nhất là 1)
    totalPages: Math.max(1, Math.ceil(total / f.pageSize)),
  };
}

// Xem chi tiết một người dùng
export async function layChiTiet(id: string) {
  const u = await users.timTheoId(id);
  // Không thấy -> 404
  if (!u) throw loiKhongTimThay("Không tìm thấy người dùng");
  return users.chuyenSangNguoiDungCongKhai(u);
}

/** Phân quyền vai trò (AD-06 bước 4). Admin không được tự đổi vai trò của chính mình. */
export async function doiVaiTro(adminId: string, targetId: string, role: Role, reason?: string) {
  // Tìm người bị đổi vai trò
  const target = await users.timTheoId(targetId);
  if (!target) throw loiKhongTimThay("Không tìm thấy người dùng");
  // Admin không được tự đổi vai trò của chính mình (tránh tự mất quyền quản trị)
  if (adminId === targetId) throw new AppError(400, "CANNOT_MODIFY_SELF", "Không thể tự thay đổi vai trò của chính mình");
  // Chỉ làm khi vai trò thực sự thay đổi
  if (target.role !== role) {
    // Transaction: đổi vai trò và ghi nhật ký phải cùng thành công
    const db = await layCoSoDuLieu();
    await db.giaoDich(async (tx) => {
      await users.datVaiTro(targetId, role, tx);
      await ghiNhatKyQuanTri(
        {
          adminId, action: "USER_ROLE_CHANGED", targetType: "user", targetId, reason,
          // Lưu vai trò cũ và mới để sau này tra cứu
          metadata: { from: target.role, to: role },
        },
        tx,
      );
    });
  }
  // Trả về thông tin mới nhất
  return await layChiTiet(targetId);
}

/** Khóa / mở khóa (AD-06 bước 3). Khóa sẽ thu hồi toàn bộ phiên đăng nhập. */
export async function khoaHoacMoKhoa(adminId: string, targetId: string, locked: boolean, reason?: string) {
  // Tìm người bị khóa/mở khóa
  const target = await users.timTheoId(targetId);
  if (!target) throw loiKhongTimThay("Không tìm thấy người dùng");
  // Không cho Admin tự khóa chính mình
  if (adminId === targetId) throw new AppError(400, "CANNOT_MODIFY_SELF", "Không thể tự khóa tài khoản của chính mình");
  // Transaction gồm: cập nhật trạng thái, (nếu khóa) thu hồi phiên, ghi nhật ký
  const db = await layCoSoDuLieu();
  await db.giaoDich(async (tx) => {
    await users.datTrangThaiKhoa(targetId, locked, reason ?? null, tx);
    // Khóa thì đăng xuất người đó khỏi mọi thiết bị ngay lập tức
    if (locked) await sessions.thuHoiTatCaPhienCuaNguoiDung(targetId, undefined, tx);
    await ghiNhatKyQuanTri(
      { adminId, action: locked ? "USER_LOCKED" : "USER_UNLOCKED", targetType: "user", targetId, reason },
      tx,
    );
  });
  return await layChiTiet(targetId);
}
