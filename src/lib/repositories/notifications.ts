// Repository for the "notifications" table (feature #10: delete notifications,
// plus the bell dropdown in the navbar).
import { randomUUID } from "node:crypto";
import { chonKetNoi, laUuid, type CoSoDuLieu } from "../db";

export type NotificationType = "post_approved" | "post_rejected" | "story_comment" | "story_like";

export interface NotificationRow {
  id: string;
  user_id: string;
  type: NotificationType;
  message: string;
  link: string | null;
  is_read: boolean;
  created_at: Date;
}

export async function createNotification(
  userId: string,
  type: NotificationType,
  message: string,
  link: string | null = null,
  tx?: CoSoDuLieu,
): Promise<NotificationRow> {
  const db = await chonKetNoi(tx);
  const rows = await db.truyVan<NotificationRow>(
    `INSERT INTO notifications (id, user_id, type, message, link) VALUES ($1, $2, $3, $4, $5) RETURNING *`,
    [randomUUID(), userId, type, message, link],
  );
  return rows[0];
}

export async function listNotifications(userId: string, tx?: CoSoDuLieu): Promise<NotificationRow[]> {
  const db = await chonKetNoi(tx);
  return db.truyVan<NotificationRow>(
    `SELECT * FROM notifications WHERE user_id = $1 ORDER BY created_at DESC LIMIT 50`,
    [userId],
  );
}

export async function countUnread(userId: string, tx?: CoSoDuLieu): Promise<number> {
  const db = await chonKetNoi(tx);
  const rows = await db.truyVan<{ c: number }>(
    `SELECT COUNT(*)::int AS c FROM notifications WHERE user_id = $1 AND is_read = FALSE`,
    [userId],
  );
  return rows[0]?.c ?? 0;
}

// Deletes one notification, but only if it belongs to this user (ownership
// check is enforced in the SQL itself, not just the caller, as defense in depth)
export async function deleteNotification(id: string, userId: string, tx?: CoSoDuLieu): Promise<void> {
  if (!laUuid(id)) return;
  const db = await chonKetNoi(tx);
  await db.truyVan(`DELETE FROM notifications WHERE id = $1 AND user_id = $2`, [id, userId]);
}

export async function markAllRead(userId: string, tx?: CoSoDuLieu): Promise<void> {
  const db = await chonKetNoi(tx);
  await db.truyVan(`UPDATE notifications SET is_read = TRUE WHERE user_id = $1`, [userId]);
}
