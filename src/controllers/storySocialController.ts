// Controller layer for /api/stories/:slug/likes and /api/stories/:slug/comments
// routes (feature #4 — likes & comments on a story's detail page).
import { sendJson, readJson } from "@/lib/http";
import { validateData, commentSchema } from "@/lib/validation";
import * as storyLikes from "@/lib/repositories/storyLikes";
import * as storyComments from "@/lib/repositories/storyComments";
import type { RouteArgs } from "@/lib/guard";

// GET /api/stories/:slug/likes
export async function getStoryLikesController(_req: Request, { auth, params }: RouteArgs<{ slug: string }>) {
  const info = await storyLikes.getStoryLikeInfo(decodeURIComponent(params.slug), auth.user.id);
  return sendJson(info);
}

// POST /api/stories/:slug/likes (toggle)
export async function toggleStoryLikeController(_req: Request, { auth, params }: RouteArgs<{ slug: string }>) {
  const slug = decodeURIComponent(params.slug);
  const likedByMe = await storyLikes.toggleStoryLike(auth.user.id, slug);
  const info = await storyLikes.getStoryLikeInfo(slug, auth.user.id);
  return sendJson({ likedByMe, count: info.count });
}

// GET /api/stories/:slug/comments
export async function listStoryCommentsController(_req: Request, { params }: RouteArgs<{ slug: string }>) {
  const rows = await storyComments.listStoryComments(decodeURIComponent(params.slug));
  return sendJson({
    comments: rows.map((r) => ({
      id: r.id,
      content: r.content,
      displayName: r.display_name,
      createdAt: r.created_at,
    })),
  });
}

// POST /api/stories/:slug/comments
export async function addStoryCommentController(req: Request, { auth, params }: RouteArgs<{ slug: string }>) {
  const slug = decodeURIComponent(params.slug);
  const input = validateData(commentSchema, await readJson(req));
  const row = await storyComments.addStoryComment(auth.user.id, slug, input.content);
  return sendJson({ id: row.id, content: row.content, createdAt: row.created_at }, 201);
}
