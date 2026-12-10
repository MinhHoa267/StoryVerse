// Repository for the "story_likes" table (feature #4: like button on a
// story's detail page — not to be confused with post_likes on community posts).
import { randomUUID } from "node:crypto";
import { chonKetNoi, type CoSoDuLieu } from "../db";

// Toggles the current user's like on a story. Returns the new liked state.
export async function toggleStoryLike(userId: string, storySlug: string, tx?: CoSoDuLieu): Promise<boolean> {
  const db = await chonKetNoi(tx);
  const existing = await db.truyVan(`SELECT 1 FROM story_likes WHERE user_id = $1 AND story_slug = $2`, [
    userId,
    storySlug,
  ]);
  if (existing.length > 0) {
    await db.truyVan(`DELETE FROM story_likes WHERE user_id = $1 AND story_slug = $2`, [userId, storySlug]);
    return false;
  }
  await db.truyVan(`INSERT INTO story_likes (id, user_id, story_slug) VALUES ($1, $2, $3)`, [
    randomUUID(),
    userId,
    storySlug,
  ]);
  return true;
}

// Total like count + whether the given user has liked this story
export async function getStoryLikeInfo(
  storySlug: string,
  userId?: string,
  tx?: CoSoDuLieu,
): Promise<{ count: number; likedByMe: boolean }> {
  const db = await chonKetNoi(tx);
  const countRows = await db.truyVan<{ c: number }>(
    `SELECT COUNT(*)::int AS c FROM story_likes WHERE story_slug = $1`,
    [storySlug],
  );
  let likedByMe = false;
  if (userId) {
    const mine = await db.truyVan(`SELECT 1 FROM story_likes WHERE user_id = $1 AND story_slug = $2`, [
      userId,
      storySlug,
    ]);
    likedByMe = mine.length > 0;
  }
  return { count: countRows[0]?.c ?? 0, likedByMe };
}
