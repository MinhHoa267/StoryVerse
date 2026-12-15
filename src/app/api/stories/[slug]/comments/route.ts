// GET  /api/stories/:slug/comments -> list comments on a story's detail page (feature #4)
// POST /api/stories/:slug/comments -> add a comment { content }
import { withAuth } from "@/lib/guard";
import { sendJson, readJson } from "@/lib/http";
import { validateData, commentSchema } from "@/lib/validation";
import * as storyComments from "@/lib/repositories/storyComments";

export const GET = withAuth<{ slug: string }>(async (_req, { params }) => {
  const rows = await storyComments.listStoryComments(decodeURIComponent(params.slug));
  return sendJson({
    comments: rows.map((r) => ({
      id: r.id,
      content: r.content,
      displayName: r.display_name,
      createdAt: r.created_at,
    })),
  });
});

export const POST = withAuth<{ slug: string }>(async (req, { auth, params }) => {
  const slug = decodeURIComponent(params.slug);
  const input = validateData(commentSchema, await readJson(req));
  const row = await storyComments.addStoryComment(auth.user.id, slug, input.content);
  // Note: stories are still static mock data with no DB-backed author, so we
  // can't notify "the author" of a new comment yet — only community-post
  // comments (below) generate notifications for now.
  return sendJson({ id: row.id, content: row.content, createdAt: row.created_at }, 201);
});
