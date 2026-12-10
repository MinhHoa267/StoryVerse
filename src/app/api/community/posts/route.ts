// GET  /api/community/posts -> the public feed (approved posts) + the
//      current user's own posts of any status, so they can see "chờ duyệt"/
//      "bị từ chối" items too (feature #12)
// POST /api/community/posts -> create a post { content, imageUrl? }
//      Text-only posts are auto-approved; posts with an image are queued
//      for admin approval before they appear in the public feed.
import { baoVeBangXacThuc } from "@/lib/guard";
import { traJson, docJson } from "@/lib/http";
import { kiemTraDuLieu, createPostSchema } from "@/lib/validation";
import * as posts from "@/lib/repositories/posts";

export const GET = baoVeBangXacThuc(async (_req, { auth }) => {
  const [feed, mine] = await Promise.all([
    posts.listApprovedPosts(),
    posts.listPostsByUser(auth.user.id),
  ]);
  return traJson({
    feed: feed.map((p) => ({
      id: p.id,
      content: p.content,
      imageUrl: p.image_url,
      displayName: p.display_name,
      likeCount: p.like_count,
      commentCount: p.comment_count,
      createdAt: p.created_at,
    })),
    myPosts: mine.map((p) => ({
      id: p.id,
      content: p.content,
      imageUrl: p.image_url,
      status: p.status,
      createdAt: p.created_at,
    })),
  });
});

export const POST = baoVeBangXacThuc(async (req, { auth }) => {
  const input = kiemTraDuLieu(createPostSchema, await docJson(req));
  // Only an image needs moderation; plain text goes live immediately
  const status = input.imageUrl ? "pending" : "approved";
  const row = await posts.createPost(auth.user.id, input.content, input.imageUrl ?? null, status);
  return traJson(
    { id: row.id, content: row.content, imageUrl: row.image_url, status: row.status, createdAt: row.created_at },
    201,
  );
});
