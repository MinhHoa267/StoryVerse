// GET  /api/community/posts/:id/comments -> list comments on a community post (feature #12)
// POST /api/community/posts/:id/comments -> add a comment { content }
import { baoVeBangXacThuc } from "@/lib/guard";
import { traJson, docJson } from "@/lib/http";
import { loiKhongTimThay } from "@/lib/errors";
import { kiemTraDuLieu, commentSchema } from "@/lib/validation";
import * as posts from "@/lib/repositories/posts";
import * as postComments from "@/lib/repositories/postComments";

export const GET = baoVeBangXacThuc<{ id: string }>(async (_req, { params }) => {
  const rows = await postComments.listPostComments(params.id);
  return traJson({
    comments: rows.map((r) => ({ id: r.id, content: r.content, displayName: r.display_name, createdAt: r.created_at })),
  });
});

export const POST = baoVeBangXacThuc<{ id: string }>(async (req, { auth, params }) => {
  const post = await posts.findPostById(params.id);
  if (!post) throw loiKhongTimThay("Post does not exist");
  const input = kiemTraDuLieu(commentSchema, await docJson(req));
  const row = await postComments.addPostComment(params.id, auth.user.id, input.content);
  return traJson({ id: row.id, content: row.content, createdAt: row.created_at }, 201);
});
