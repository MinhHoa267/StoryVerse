// Repository for the "favorites" table (feature #10: library > favorites tab).
// Pure DB access only — no business rules here.
import { randomUUID } from "node:crypto";
import { pickConnection, type Database } from "../db";

export interface FavoriteRow {
  id: string;
  user_id: string;
  story_slug: string;
  created_at: Date;
}

// Adds a story to a user's favorites. Idempotent: favoriting twice is a no-op,
// not an error (ON CONFLICT DO NOTHING).
export async function addFavorite(userId: string, storySlug: string, tx?: Database): Promise<void> {
  const db = await pickConnection(tx);
  await db.query(
    `INSERT INTO favorites (id, user_id, story_slug) VALUES ($1, $2, $3)
     ON CONFLICT (user_id, story_slug) DO NOTHING`,
    [randomUUID(), userId, storySlug],
  );
}

// Removes a story from favorites (no-op if it wasn't favorited)
export async function removeFavorite(userId: string, storySlug: string, tx?: Database): Promise<void> {
  const db = await pickConnection(tx);
  await db.query(`DELETE FROM favorites WHERE user_id = $1 AND story_slug = $2`, [userId, storySlug]);
}

// Lists every story slug a user has favorited, most recent first
export async function listFavorites(userId: string, tx?: Database): Promise<FavoriteRow[]> {
  const db = await pickConnection(tx);
  return db.query<FavoriteRow>(
    `SELECT * FROM favorites WHERE user_id = $1 ORDER BY created_at DESC`,
    [userId],
  );
}

// Checks whether a single story is already favorited by this user
export async function isFavorited(userId: string, storySlug: string, tx?: Database): Promise<boolean> {
  const db = await pickConnection(tx);
  const rows = await db.query(`SELECT 1 FROM favorites WHERE user_id = $1 AND story_slug = $2`, [
    userId,
    storySlug,
  ]);
  return rows.length > 0;
}

// Removes every favorite for this user ("xóa tất cả" in the library UI)
export async function clearFavorites(userId: string, tx?: Database): Promise<void> {
  const db = await pickConnection(tx);
  await db.query(`DELETE FROM favorites WHERE user_id = $1`, [userId]);
}
