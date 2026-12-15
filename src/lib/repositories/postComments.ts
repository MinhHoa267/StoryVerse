// Repository for the "post_comments" table (feature #12: comments on a community post).
import { randomUUID } from "node:crypto";
import { pickConnection, type Database } from "../db";

export interface PostCommentRow {
  id: string;
  post_id: string;
  user_id: string;
  content: string;
  created_at: Date;
}

export async function addPostComment(
  postId: string,
  userId: string,
  content: string,
  tx?: Database,
): Promise<PostCommentRow> {
  const db = await pickConnection(tx);
  const rows = await db.query<PostCommentRow>(
    `INSERT INTO post_comments (id, post_id, user_id, content) VALUES ($1, $2, $3, $4) RETURNING *`,
    [randomUUID(), postId, userId, content],
  );
  return rows[0];
}

export async function listPostComments(
  postId: string,
  tx?: Database,
): Promise<(PostCommentRow & { display_name: string })[]> {
  const db = await pickConnection(tx);
  return db.query(
    `SELECT pc.*, u.display_name FROM post_comments pc JOIN users u ON u.id = pc.user_id
     WHERE pc.post_id = $1 ORDER BY pc.created_at ASC`,
    [postId],
  );
}
