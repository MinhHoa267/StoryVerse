// Repository for the "posts" table (feature #12: community feed, now backed
// by a real shared table instead of per-browser mock state).
import { randomUUID } from "node:crypto";
import { pickConnection, isUuid, type Database } from "../db";

export type PostStatus = "pending" | "approved" | "rejected";

export interface PostRow {
  id: string;
  user_id: string;
  content: string;
  image_url: string | null;
  status: PostStatus;
  created_at: Date;
}

export async function createPost(
  userId: string,
  content: string,
  imageUrl: string | null,
  // A post with an image starts "pending" until an admin approves it; a
  // text-only post is auto-approved and shows up immediately.
  status: PostStatus,
  tx?: Database,
): Promise<PostRow> {
  const db = await pickConnection(tx);
  const rows = await db.query<PostRow>(
    `INSERT INTO posts (id, user_id, content, image_url, status) VALUES ($1, $2, $3, $4, $5) RETURNING *`,
    [randomUUID(), userId, content, imageUrl, status],
  );
  return rows[0];
}

// Public feed: only approved posts, newest first, with the author's display name + like/comment counts
export async function listApprovedPosts(
  tx?: Database,
): Promise<(PostRow & { display_name: string; like_count: number; comment_count: number })[]> {
  const db = await pickConnection(tx);
  return db.query(
    `SELECT p.*, u.display_name,
            (SELECT COUNT(*)::int FROM post_likes pl WHERE pl.post_id = p.id) AS like_count,
            (SELECT COUNT(*)::int FROM post_comments pc WHERE pc.post_id = p.id) AS comment_count
     FROM posts p
     JOIN users u ON u.id = p.user_id
     WHERE p.status = 'approved'
     ORDER BY p.created_at DESC
     LIMIT 100`,
  );
}

// A single user's own posts, every status included (so they can see "chờ duyệt / bị từ chối")
export async function listPostsByUser(userId: string, tx?: Database): Promise<PostRow[]> {
  const db = await pickConnection(tx);
  return db.query<PostRow>(`SELECT * FROM posts WHERE user_id = $1 ORDER BY created_at DESC`, [userId]);
}

// Admin moderation queue: posts awaiting a decision (mainly ones with an image)
export async function listPendingPosts(
  tx?: Database,
): Promise<(PostRow & { display_name: string })[]> {
  const db = await pickConnection(tx);
  return db.query(
    `SELECT p.*, u.display_name FROM posts p JOIN users u ON u.id = p.user_id
     WHERE p.status = 'pending' ORDER BY p.created_at ASC`,
  );
}

export async function findPostById(id: string, tx?: Database): Promise<PostRow | undefined> {
  if (!isUuid(id)) return undefined;
  const db = await pickConnection(tx);
  return (await db.query<PostRow>(`SELECT * FROM posts WHERE id = $1`, [id]))[0];
}

export async function setPostStatus(id: string, status: PostStatus, tx?: Database): Promise<void> {
  const db = await pickConnection(tx);
  await db.query(`UPDATE posts SET status = $1 WHERE id = $2`, [status, id]);
}

export async function deletePost(id: string, tx?: Database): Promise<void> {
  const db = await pickConnection(tx);
  await db.query(`DELETE FROM posts WHERE id = $1`, [id]);
}
