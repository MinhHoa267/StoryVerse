// GET  /api/stories/:slug/likes -> { count, likedByMe } (feature #4)
// POST /api/stories/:slug/likes -> toggle the current user's like
import { baoVeBangXacThuc } from "@/lib/guard";
import { traJson } from "@/lib/http";
import * as storyLikes from "@/lib/repositories/storyLikes";

export const GET = baoVeBangXacThuc<{ slug: string }>(async (_req, { auth, params }) => {
  const info = await storyLikes.getStoryLikeInfo(decodeURIComponent(params.slug), auth.user.id);
  return traJson(info);
});

export const POST = baoVeBangXacThuc<{ slug: string }>(async (_req, { auth, params }) => {
  const likedByMe = await storyLikes.toggleStoryLike(auth.user.id, decodeURIComponent(params.slug));
  const info = await storyLikes.getStoryLikeInfo(decodeURIComponent(params.slug), auth.user.id);
  return traJson({ likedByMe, count: info.count });
});
