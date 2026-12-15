// GET  /api/community/posts/:id/comments -> list comments on a community post (feature #12)
// POST /api/community/posts/:id/comments -> add a comment { content }
import { withAuth } from "@/lib/guard";
import { sendJson, readJson } from "@/lib/http";
import { notFoundError } from "@/lib/errors";
import { validateData, commentSchema } from "@/lib/validation";
import * as posts from "@/lib/repositories/posts";
import * as postComments from "@/lib/repositories/postComments";

export const GET = withAuth<{ id: string }>(async (_req, { params }) => {
  const rows = await postComments.listPostComments(params.id);
  return sendJson({
    comments: rows.map((r) => ({ id: r.id, content: r.content, displayName: r.display_name, createdAt: r.created_at })),
  });
});

export const POST = withAuth<{ id: string }>(async (req, { auth, params }) => {
  const post = await posts.findPostById(params.id);
  if (!post) throw notFoundError("Post does not exist");
  const input = validateData(commentSchema, await readJson(req));
  const row = await postComments.addPostComment(params.id, auth.user.id, input.content);
  return sendJson({ id: row.id, content: row.content, createdAt: row.created_at }, 201);
});
