// ===== Truy cập bảng "admin_audit_logs" (nhật ký thao tác của Admin) =====
import { randomUUID } from "node:crypto"; // Sinh ID
import { pickConnection, type Database } from "../db"; // Kết nối DB

// Ghi một dòng nhật ký: ai (adminId) làm gì (action) lên đối tượng nào, vì sao
export async function logAdminAction(
  i: {
    adminId: string; // Admin thực hiện
    action: string; // Hành động, vd USER_LOCKED
    targetType: string; // Loại đối tượng, vd "user"
    targetId: string; // ID đối tượng
    reason?: string | null; // Lý do (nếu có)
    metadata?: unknown; // Thông tin thêm (vd vai trò cũ -> mới)
  },
  tx?: Database,
) {
  const db = await pickConnection(tx);
  await db.query(
    `INSERT INTO admin_audit_logs (id,admin_id,action,target_type,target_id,reason,metadata)
     VALUES ($1,$2,$3,$4,$5,$6,$7)`,
    [
      randomUUID(), // id
      i.adminId,
      i.action,
      i.targetType,
      i.targetId,
      i.reason ?? null, // Không có lý do thì lưu null
      // Cột JSONB: truyền chuỗi JSON, Postgres tự ép sang jsonb
      i.metadata ? JSON.stringify(i.metadata) : null,
    ],
  );
}

// Một dòng nhật ký như lưu trong DB
export interface AuditLogRow {
  id: string; admin_id: string; action: string; target_type: string; target_id: string;
  reason: string | null; metadata: Record<string, unknown> | null; created_at: Date;
}

// Đọc toàn bộ nhật ký theo thứ tự ghi (chủ yếu dùng trong test để kiểm tra)
export async function listAdminLogs(): Promise<AuditLogRow[]> {
  const db = await pickConnection();
  // Sắp theo "stt" (cột tự tăng) để đúng thứ tự ghi dù cùng thời điểm
  return db.query<AuditLogRow>("SELECT * FROM admin_audit_logs ORDER BY stt");
}
