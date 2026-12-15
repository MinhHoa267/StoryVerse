// Repository for the "post_likes" table (feature #12: likes on a community post).
import { randomUUID } from "node:crypto";
import { pickConnection, type Database } from "../db";

// Toggles the current user's like on a post. Returns the new liked state.
export async function togglePostLike(postId: string, userId: string, tx?: Database): Promise<boolean> {
  const db = await pickConnection(tx);
  const existing = await db.query(`SELECT 1 FROM post_likes WHERE post_id = $1 AND user_id = $2`, [
    postId,
    userId,
  ]);
  if (existing.length > 0) {
    await db.query(`DELETE FROM post_likes WHERE post_id = $1 AND user_id = $2`, [postId, userId]);
    return false;
  }
  await db.query(`INSERT INTO post_likes (id, post_id, user_id) VALUES ($1, $2, $3)`, [
    randomUUID(),
    postId,
    userId,
  ]);
  return true;
}
