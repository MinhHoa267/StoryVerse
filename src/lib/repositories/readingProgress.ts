// Repository for the "reading_progress" table (features #3 and #6: resume
// reading/listening where you left off, across reload / re-login / devices,
// and keep the playback position when switching AI voice mid-listen).
import { randomUUID } from "node:crypto";
import { pickConnection, type Database } from "../db";

export type ProgressKind = "read" | "listen";

export interface ReadingProgressRow {
  id: string;
  user_id: string;
  story_slug: string;
  kind: ProgressKind;
  chapter_no: number;
  position_seconds: string; // Postgres NUMERIC comes back as a string
  scroll_fraction: number; // 0.0–1.0, chỉ có ý nghĩa với kind='read'
  voice: string | null;
  updated_at: Date;
}

// Creates or updates the single progress row for (user, story, kind).
export async function upsertProgress(
  userId: string,
  storySlug: string,
  kind: ProgressKind,
  data: { chapterNo: number; positionSeconds?: number; scrollFraction?: number; voice?: string | null },
  tx?: Database,
): Promise<ReadingProgressRow> {
  const db = await pickConnection(tx);
  const rows = await db.query<ReadingProgressRow>(
    `INSERT INTO reading_progress (id, user_id, story_slug, kind, chapter_no, position_seconds, scroll_fraction, voice)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
     ON CONFLICT (user_id, story_slug, kind) DO UPDATE SET
       chapter_no = EXCLUDED.chapter_no,
       position_seconds = EXCLUDED.position_seconds,
       scroll_fraction = EXCLUDED.scroll_fraction,
       voice = EXCLUDED.voice,
       updated_at = now()
     RETURNING *`,
    [
      randomUUID(),
      userId,
      storySlug,
      kind,
      data.chapterNo,
      data.positionSeconds ?? 0,
      data.scrollFraction ?? 0,
      data.voice ?? null,
    ],
  );
  return rows[0];
}

// Gets the saved progress for one story + kind (undefined if never saved)
export async function getProgress(
  userId: string,
  storySlug: string,
  kind: ProgressKind,
  tx?: Database,
): Promise<ReadingProgressRow | undefined> {
  const db = await pickConnection(tx);
  const rows = await db.query<ReadingProgressRow>(
    `SELECT * FROM reading_progress WHERE user_id = $1 AND story_slug = $2 AND kind = $3`,
    [userId, storySlug, kind],
  );
  return rows[0];
}

// Lists every story the user has progress on (for the library's "Lịch sử đọc/nghe" tab)
export async function listProgress(
  userId: string,
  kind?: ProgressKind,
  tx?: Database,
): Promise<ReadingProgressRow[]> {
  const db = await pickConnection(tx);
  if (kind) {
    return db.query<ReadingProgressRow>(
      `SELECT * FROM reading_progress WHERE user_id = $1 AND kind = $2 ORDER BY updated_at DESC`,
      [userId, kind],
    );
  }
  return db.query<ReadingProgressRow>(
    `SELECT * FROM reading_progress WHERE user_id = $1 ORDER BY updated_at DESC`,
    [userId],
  );
}

// Deletes one history entry ("Xóa" button per row in the library UI)
export async function deleteProgress(
  userId: string,
  storySlug: string,
  kind: ProgressKind,
  tx?: Database,
): Promise<void> {
  const db = await pickConnection(tx);
  await db.query(`DELETE FROM reading_progress WHERE user_id = $1 AND story_slug = $2 AND kind = $3`, [
    userId,
    storySlug,
    kind,
  ]);
}

// Clears all history for the user ("Xóa tất cả ›" link in the library UI)
export async function clearAllProgress(userId: string, tx?: Database): Promise<void> {
  const db = await pickConnection(tx);
  await db.query(`DELETE FROM reading_progress WHERE user_id = $1`, [userId]);
}
