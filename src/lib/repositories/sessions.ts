// ===== Truy cập bảng "sessions" (phiên đăng nhập) =====
import { randomUUID } from "node:crypto"; // Sinh ID
import { chonKetNoi, laUuid, type CoSoDuLieu } from "../db"; // Kết nối DB

// Một dòng trong bảng sessions
export interface SessionRow {
  id: string;
  user_id: string;
  refresh_token_hash: string | null; // Hash refresh token (null nếu không Ghi nhớ đăng nhập)
  refresh_expires_at: Date | null;
  created_at: Date;
  revoked_at: Date | null; // Có giá trị = đã bị thu hồi
}

// Tạo phiên đăng nhập mới cho user; refresh chỉ truyền khi người dùng chọn Ghi nhớ đăng nhập
export async function taoPhienDangNhap(
  userId: string,
  refresh?: { hash: string; expiresAt: Date },
  tx?: CoSoDuLieu,
): Promise<SessionRow> {
  const db = await chonKetNoi(tx);
  // INSERT ... RETURNING * để lấy luôn dòng vừa tạo
  const rows = await db.truyVan<SessionRow>(
    `INSERT INTO sessions (id,user_id,refresh_token_hash,refresh_expires_at) VALUES ($1,$2,$3,$4) RETURNING *`,
    // Không có refresh thì lưu null
    [randomUUID(), userId, refresh?.hash ?? null, refresh?.expiresAt ?? null],
  );
  return rows[0];
}

// Tìm phiên theo ID
export async function timPhien(id: string, tx?: CoSoDuLieu): Promise<SessionRow | undefined> {
  // ID sai định dạng UUID thì không thể tồn tại (tránh Postgres báo lỗi ép kiểu)
  if (!laUuid(id)) return undefined;
  const db = await chonKetNoi(tx);
  return (await db.truyVan<SessionRow>("SELECT * FROM sessions WHERE id=$1", [id]))[0];
}
// Tìm phiên theo hash của refresh token
export async function timTheoMaBamRefresh(hash: string, tx?: CoSoDuLieu): Promise<SessionRow | undefined> {
  const db = await chonKetNoi(tx);
  return (await db.truyVan<SessionRow>("SELECT * FROM sessions WHERE refresh_token_hash=$1", [hash]))[0];
}

// "Xoay vòng" refresh token: thay hash cũ bằng hash mới (token cũ dùng lại sẽ không còn hiệu lực)
export async function xoayVongRefresh(id: string, hash: string, expiresAt: Date, tx?: CoSoDuLieu) {
  const db = await chonKetNoi(tx);
  await db.truyVan("UPDATE sessions SET refresh_token_hash=$1, refresh_expires_at=$2 WHERE id=$3", [hash, expiresAt, id]);
}
// Thu hồi một phiên (đăng xuất); chỉ ghi lần đầu nên gọi nhiều lần vẫn an toàn
export async function thuHoiPhien(id: string, tx?: CoSoDuLieu) {
  // ID sai định dạng thì không có phiên nào để thu hồi
  if (!laUuid(id)) return;
  const db = await chonKetNoi(tx);
  await db.truyVan("UPDATE sessions SET revoked_at=now() WHERE id=$1 AND revoked_at IS NULL", [id]);
}
// Thu hồi tất cả phiên còn hiệu lực của một user, có thể loại trừ một phiên (vd phiên hiện tại)
export async function thuHoiTatCaPhienCuaNguoiDung(userId: string, exceptSessionId?: string, tx?: CoSoDuLieu) {
  const db = await chonKetNoi(tx);
  // Có phiên cần loại trừ thì thêm điều kiện id<>$2, không thì thu hồi tất cả
  if (exceptSessionId && laUuid(exceptSessionId)) {
    await db.truyVan("UPDATE sessions SET revoked_at=now() WHERE user_id=$1 AND revoked_at IS NULL AND id<>$2", [
      userId,
      exceptSessionId,
    ]);
  } else {
    await db.truyVan("UPDATE sessions SET revoked_at=now() WHERE user_id=$1 AND revoked_at IS NULL", [userId]);
  }
}
