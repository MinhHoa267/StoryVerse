// Repository for the "story_comments" table (feature #4: comments on a
// story's detail page).
import { randomUUID } from "node:crypto";
import { pickConnection, type Database } from "../db";

export interface StoryCommentRow {
  id: string;
  user_id: string;
  story_slug: string;
  content: string;
  rating: number | null;
  created_at: Date;
}

export async function addStoryComment(
  userId: string,
  storySlug: string,
  content: string,
  rating: number | null,
  tx?: Database,
): Promise<StoryCommentRow> {
  const db = await pickConnection(tx);
  const rows = await db.query<StoryCommentRow>(
    `INSERT INTO story_comments (id, user_id, story_slug, content, rating) VALUES ($1, $2, $3, $4, $5) RETURNING *`,
    [randomUUID(), userId, storySlug, content, rating],
  );
  return rows[0];
}

// Live average ★ rating + how many comments actually included a rating.
// Comments left without a star (rating IS NULL) don't count toward either number.
export async function getStoryRatingSummary(
  storySlug: string,
  tx?: Database,
): Promise<{ average: number; count: number }> {
  const db = await pickConnection(tx);
  const rows = await db.query<{ avg: string | null; c: number }>(
    `SELECT AVG(rating)::float AS avg, COUNT(rating)::int AS c FROM story_comments WHERE story_slug = $1 AND rating IS NOT NULL`,
    [storySlug],
  );
  const c = rows[0]?.c ?? 0;
  const avg = rows[0]?.avg;
  return { average: c > 0 ? Number(avg) : 0, count: c };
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
