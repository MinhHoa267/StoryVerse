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

// GET /api/stories/:slug/comments → bình luận mới nhất trước, kèm sao đánh giá
// (nếu có) của từng bình luận, và điểm ★ trung bình thật tính từ các đánh giá đó.
export async function listStoryCommentsController(_req: Request, { params }: RouteArgs<{ slug: string }>) {
  const slug = decodeURIComponent(params.slug);
  const [rows, ratingSummary] = await Promise.all([
    storyComments.listStoryComments(slug),
    storyComments.getStoryRatingSummary(slug),
  ]);
  return sendJson({
    comments: rows.map((r) => ({
      id: r.id,
      content: r.content,
      rating: r.rating,
      displayName: r.display_name,
      createdAt: r.created_at,
    })),
    ratingSummary,
  });
}

// POST /api/stories/:slug/comments → { content, rating? }
// rating (1-5) là tùy chọn: ai cũng thấy được bình luận lẫn số sao đã chấm,
// và số sao này sẽ được gộp vào điểm ★ trung bình hiển thị ở đầu trang.
export async function addStoryCommentController(req: Request, { auth, params }: RouteArgs<{ slug: string }>) {
  const slug = decodeURIComponent(params.slug);
  const input = validateData(commentSchema, await readJson(req));
  const row = await storyComments.addStoryComment(auth.user.id, slug, input.content, input.rating ?? null);
  const ratingSummary = await storyComments.getStoryRatingSummary(slug);
  return sendJson(
    { id: row.id, content: row.content, rating: row.rating, createdAt: row.created_at, ratingSummary },
    201,
  );
}
