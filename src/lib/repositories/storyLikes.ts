// Repository for the "story_likes" table (feature #4: like button on a
// story's detail page — not to be confused with post_likes on community posts).
import { randomUUID } from "node:crypto";
import { pickConnection, type Database } from "../db";

// Toggles the current user's like on a story. Returns the new liked state.
export async function toggleStoryLike(userId: string, storySlug: string, tx?: Database): Promise<boolean> {
  const db = await pickConnection(tx);
  const existing = await db.query(`SELECT 1 FROM story_likes WHERE user_id = $1 AND story_slug = $2`, [
    userId,
    storySlug,
  ]);
  if (existing.length > 0) {
    await db.query(`DELETE FROM story_likes WHERE user_id = $1 AND story_slug = $2`, [userId, storySlug]);
    return false;
  }
  await db.query(`INSERT INTO story_likes (id, user_id, story_slug) VALUES ($1, $2, $3)`, [
    randomUUID(),
    userId,
    storySlug,
  ]);
  return true;
}

// Sets (not toggles) the current user's like state on a story. Idempotent —
// used to keep "lượt thích công khai" in lock-step with "Yêu thích" (favorite),
// since the two buttons were merged into one action.
export async function setStoryLike(
  userId: string,
  storySlug: string,
  liked: boolean,
  tx?: Database,
): Promise<void> {
  const db = await pickConnection(tx);
  if (liked) {
    await db.query(
      `INSERT INTO story_likes (id, user_id, story_slug) VALUES ($1, $2, $3)
       ON CONFLICT (user_id, story_slug) DO NOTHING`,
      [randomUUID(), userId, storySlug],
    );
  } else {
    await db.query(`DELETE FROM story_likes WHERE user_id = $1 AND story_slug = $2`, [userId, storySlug]);
  }
}

// Removes every like this user has given (used when "xóa tất cả" clears the
// whole favorites library — since liking only ever happens via favoriting now,
// clearing favorites must clear the matching likes too).
export async function clearStoryLikesForUser(userId: string, tx?: Database): Promise<void> {
  const db = await pickConnection(tx);
  await db.query(`DELETE FROM story_likes WHERE user_id = $1`, [userId]);
}

// Total like count + whether the given user has liked this story
export async function getStoryLikeInfo(
  storySlug: string,
  userId?: string,
  tx?: Database,
): Promise<{ count: number; likedByMe: boolean }> {
  const db = await pickConnection(tx);
  const countRows = await db.query<{ c: number }>(
    `SELECT COUNT(*)::int AS c FROM story_likes WHERE story_slug = $1`,
    [storySlug],
  );
  let likedByMe = false;
  if (userId) {
    const mine = await db.query(`SELECT 1 FROM story_likes WHERE user_id = $1 AND story_slug = $2`, [
      userId,
      storySlug,
    ]);
    likedByMe = mine.length > 0;
  }
  return { count: countRows[0]?.c ?? 0, likedByMe };
}
