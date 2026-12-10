// ===== Truy cập bảng "users" (repository: chỉ làm việc với CSDL, không chứa luật nghiệp vụ) =====
import { randomUUID } from "node:crypto"; // Sinh ID UUID
import { chonKetNoi, laUuid, type CoSoDuLieu } from "../db"; // Kết nối DB, chọn kết nối, kiểm tra UUID
import type { Role } from "../rbac"; // Kiểu vai trò

// Một dòng trong bảng users đúng như lưu trong DB (tên cột dạng snake_case)
export interface UserRow {
  id: string;
  email: string;
  username: string;
  display_name: string;
  password_hash: string; // Mật khẩu đã băm - KHÔNG được trả ra ngoài API
  role: Role;
  is_locked: boolean; // false = bình thường, true = bị khóa
  locked_reason: string | null;
  created_at: Date; // Postgres trả TIMESTAMPTZ về dạng Date
  updated_at: Date;
}

/** User trả ra ngoài API - tuyệt đối không có password_hash. */
export interface PublicUser {
  id: string;
  email: string;
  username: string;
  displayName: string;
  role: Role;
  isLocked: boolean;
  lockedReason: string | null;
  createdAt: string;
}

// Chuyển dòng DB sang dạng an toàn để trả cho client (bỏ mật khẩu, đổi tên field sang camelCase)
export const chuyenSangNguoiDungCongKhai = (r: UserRow): PublicUser => ({
  id: r.id,
  email: r.email,
  username: r.username,
  displayName: r.display_name,
  role: r.role,
  isLocked: r.is_locked, // Postgres đã trả về boolean sẵn
  lockedReason: r.locked_reason,
  createdAt: new Date(r.created_at).toISOString(), // Date -> chuỗi ISO cho JSON
});

// Thêm một người dùng mới vào DB và trả về dòng vừa tạo
export async function taoNguoiDung(
  i: {
    email: string;
    username: string;
    displayName: string;
    passwordHash: string;
    role?: Role;
  },
  tx?: CoSoDuLieu, // Truyền vào khi đang chạy trong transaction
): Promise<UserRow> {
  const db = await chonKetNoi(tx);
  // INSERT ... RETURNING * : thêm xong trả luôn dòng vừa tạo (không cần SELECT lại)
  // Dùng $1,$2... để truyền tham số an toàn (chống SQL injection); created_at/updated_at lấy mặc định now()
  const rows = await db.truyVan<UserRow>(
    `INSERT INTO users (id,email,username,display_name,password_hash,role)
     VALUES ($1,$2,$3,$4,$5,$6) RETURNING *`,
    // Không truyền role thì mặc định USER
    [randomUUID(), i.email, i.username, i.displayName, i.passwordHash, i.role ?? "USER"],
  );
  return rows[0];
}

// Tìm người dùng theo ID (không thấy -> undefined)
export async function timTheoId(id: string, tx?: CoSoDuLieu): Promise<UserRow | undefined> {
  // ID sai định dạng UUID thì chắc chắn không tồn tại, khỏi hỏi DB
  if (!laUuid(id)) return undefined;
  const db = await chonKetNoi(tx);
  return (await db.truyVan<UserRow>("SELECT * FROM users WHERE id=$1", [id]))[0];
}
// Tìm theo email (không phân biệt hoa thường nhờ lower() khớp với unique index)
export async function timTheoEmail(email: string, tx?: CoSoDuLieu): Promise<UserRow | undefined> {
  const db = await chonKetNoi(tx);
  return (await db.truyVan<UserRow>("SELECT * FROM users WHERE lower(email)=lower($1)", [email]))[0];
}
// Tìm theo tên đăng nhập (không phân biệt hoa thường)
export async function timTheoTenDangNhap(u: string, tx?: CoSoDuLieu): Promise<UserRow | undefined> {
  const db = await chonKetNoi(tx);
  return (await db.truyVan<UserRow>("SELECT * FROM users WHERE lower(username)=lower($1)", [u]))[0];
}
// Tìm theo "định danh": người dùng có thể nhập email hoặc username đều được
export async function timTheoDinhDanh(id: string, tx?: CoSoDuLieu): Promise<UserRow | undefined> {
  const db = await chonKetNoi(tx);
  return (
    await db.truyVan<UserRow>("SELECT * FROM users WHERE lower(email)=lower($1) OR lower(username)=lower($1) LIMIT 1", [id])
  )[0];
}

// Cập nhật mật khẩu (đã băm) cho một người dùng
export async function capNhatMatKhau(userId: string, hash: string, tx?: CoSoDuLieu) {
  const db = await chonKetNoi(tx);
  await db.truyVan("UPDATE users SET password_hash=$1, updated_at=now() WHERE id=$2", [hash, userId]);
}
// Đổi vai trò (USER/ADMIN) của một người dùng
export async function datVaiTro(userId: string, role: Role, tx?: CoSoDuLieu) {
  const db = await chonKetNoi(tx);
  await db.truyVan("UPDATE users SET role=$1, updated_at=now() WHERE id=$2", [role, userId]);
}
// Khóa hoặc mở khóa tài khoản; khi mở khóa thì xóa luôn lý do khóa
export async function datTrangThaiKhoa(userId: string, locked: boolean, reason: string | null, tx?: CoSoDuLieu) {
  const db = await chonKetNoi(tx);
  await db.truyVan("UPDATE users SET is_locked=$1, locked_reason=$2, updated_at=now() WHERE id=$3", [
    locked,
    locked ? reason : null,
    userId,
  ]);
}

// Bộ lọc cho danh sách người dùng
export interface ListFilter {
  q?: string; // Từ khóa tìm theo email/username/tên hiển thị
  role?: Role; // Lọc theo vai trò
  status?: "active" | "locked"; // Lọc theo trạng thái
  page: number; // Trang hiện tại (bắt đầu từ 1)
  pageSize: number; // Số dòng mỗi trang
}

// Lấy danh sách người dùng theo bộ lọc + phân trang; trả về các dòng và tổng số dòng khớp
export async function layDanhSachNguoiDung(f: ListFilter): Promise<{ rows: UserRow[]; total: number }> {
  // Các điều kiện WHERE sẽ được ghép dần
  const where: string[] = [];
  // Giá trị tương ứng với các $n trong điều kiện
  const args: unknown[] = [];
  if (f.q) {
    // Thoát các ký tự đặc biệt của LIKE (\ % _) để người dùng không "chơi" wildcard, rồi bao bằng %...%
    args.push(`%${f.q.replace(/[\\%_]/g, (c) => "\\" + c)}%`);
    // ILIKE = LIKE không phân biệt hoa thường; cùng một tham số $n dùng lại cho 3 cột
    const n = args.length;
    where.push(`(email ILIKE $${n} OR username ILIKE $${n} OR display_name ILIKE $${n})`);
  }
  if (f.role) {
    // Lọc theo vai trò
    args.push(f.role);
    where.push(`role=$${args.length}`);
  }
  // Lọc theo trạng thái khóa
  if (f.status) where.push(f.status === "locked" ? "is_locked=TRUE" : "is_locked=FALSE");
  // Ghép thành mệnh đề WHERE (rỗng nếu không có điều kiện)
  const w = where.length ? `WHERE ${where.join(" AND ")}` : "";
  const db = await chonKetNoi();
  // Đếm tổng số dòng khớp (COUNT trả về bigint -> ép sang int để nhận được kiểu số của JS)
  const dem = await db.truyVan<{ c: number }>(`SELECT COUNT(*)::int AS c FROM users ${w}`, args);
  // Lấy các dòng của trang hiện tại, mới nhất trước
  const rows = await db.truyVan<UserRow>(
    `SELECT * FROM users ${w} ORDER BY created_at DESC, id LIMIT $${args.length + 1} OFFSET $${args.length + 2}`,
    // LIMIT = số dòng/trang; OFFSET = số dòng bỏ qua của các trang trước
    [...args, f.pageSize, (f.page - 1) * f.pageSize],
  );
  return { rows, total: dem[0].c };
}
