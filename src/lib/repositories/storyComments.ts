// Repository for the "story_comments" table (feature #4: comments on a
// story's detail page).
import { randomUUID } from "node:crypto";
import { pickConnection, type Database } from "../db";

export interface StoryCommentRow {
  id: string;
  user_id: string;
  story_slug: string;
  content: string;
  created_at: Date;
}

export async function addStoryComment(
  userId: string,
  storySlug: string,
  content: string,
  tx?: Database,
): Promise<StoryCommentRow> {
  const db = await pickConnection(tx);
  const rows = await db.query<StoryCommentRow>(
    `INSERT INTO story_comments (id, user_id, story_slug, content) VALUES ($1, $2, $3, $4) RETURNING *`,
    [randomUUID(), userId, storySlug, content],
  );
  return rows[0];
}

// Lists comments for a story, newest first, joined with the author's display name
export async function listStoryComments(
  storySlug: string,
  tx?: Database,
): Promise<(StoryCommentRow & { display_name: string })[]> {
  const db = await pickConnection(tx);
  return db.query<StoryCommentRow & { display_name: string }>(
    `SELECT sc.*, u.display_name
     FROM story_comments sc
     JOIN users u ON u.id = sc.user_id
     WHERE sc.story_slug = $1
     ORDER BY sc.created_at DESC`,
    [storySlug],
  );
}
