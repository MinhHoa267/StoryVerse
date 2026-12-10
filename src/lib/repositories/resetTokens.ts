// ===== Truy cập bảng "password_reset_tokens" (token đặt lại mật khẩu) =====
import { randomUUID } from "node:crypto"; // Sinh ID
import { chonKetNoi, type CoSoDuLieu } from "../db"; // Kết nối DB

// Một dòng trong bảng token đặt lại mật khẩu
export interface ResetTokenRow {
  id: string;
  user_id: string;
  token_hash: string;
  expires_at: Date;
  used_at: Date | null; // Có giá trị = đã dùng
}

/** Tạo token mới và vô hiệu hóa các token chưa dùng trước đó của user. */
export async function taoTokenDatLai(userId: string, hash: string, expiresAt: Date, tx?: CoSoDuLieu) {
  const db = await chonKetNoi(tx);
  // Transaction: hoặc cả 2 lệnh cùng thành công, hoặc cả 2 cùng hủy
  // (nếu nơi gọi đã mở transaction sẵn thì dùng luôn, vì không hỗ trợ transaction lồng nhau)
  const chay = async (t: CoSoDuLieu) => {
    // Đánh dấu các token cũ chưa dùng của user là đã dùng (vô hiệu hóa)
    await t.truyVan("UPDATE password_reset_tokens SET used_at=now() WHERE user_id=$1 AND used_at IS NULL", [userId]);
    // Thêm token mới
    await t.truyVan("INSERT INTO password_reset_tokens (id,user_id,token_hash,expires_at) VALUES ($1,$2,$3,$4)", [
      randomUUID(),
      userId,
      hash,
      expiresAt,
    ]);
  };
  if (tx) await chay(tx);
  else await db.giaoDich(chay);
}
// Tìm token theo hash
export async function timTokenDatLai(hash: string, tx?: CoSoDuLieu): Promise<ResetTokenRow | undefined> {
  const db = await chonKetNoi(tx);
  return (await db.truyVan<ResetTokenRow>("SELECT * FROM password_reset_tokens WHERE token_hash=$1", [hash]))[0];
}
// Đánh dấu token đã được sử dụng (mỗi token chỉ dùng 1 lần)
export async function danhDauTokenDaDung(id: string, tx?: CoSoDuLieu) {
  const db = await chonKetNoi(tx);
  await db.truyVan("UPDATE password_reset_tokens SET used_at=now() WHERE id=$1", [id]);
}
