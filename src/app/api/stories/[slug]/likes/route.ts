// GET  /api/stories/:slug/likes -> { count, likedByMe } (feature #4)
// POST /api/stories/:slug/likes -> toggle the current user's like
import { withAuth } from "@/lib/guard";
import { sendJson } from "@/lib/http";
import * as storyLikes from "@/lib/repositories/storyLikes";

export const GET = withAuth<{ slug: string }>(async (_req, { auth, params }) => {
  const info = await storyLikes.getStoryLikeInfo(decodeURIComponent(params.slug), auth.user.id);
  return sendJson(info);
});

export const POST = withAuth<{ slug: string }>(async (_req, { auth, params }) => {
  const likedByMe = await storyLikes.toggleStoryLike(auth.user.id, decodeURIComponent(params.slug));
  const info = await storyLikes.getStoryLikeInfo(decodeURIComponent(params.slug), auth.user.id);
  return sendJson({ likedByMe, count: info.count });
});
