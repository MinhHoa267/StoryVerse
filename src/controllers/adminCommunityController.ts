// Controller layer for /api/admin/community/posts/* routes (feature #12,
// Admin-only moderation queue).
import { sendJson, readJson } from "@/lib/http";
import { notFoundError } from "@/lib/errors";
import { validateData, moderatePostSchema } from "@/lib/validation";
import * as posts from "@/lib/repositories/posts";
import * as notifications from "@/lib/repositories/notifications";
import type { RouteArgs } from "@/lib/guard";

// GET /api/admin/community/posts
export async function listPendingPostsController() {
  const rows = await posts.listPendingPosts();
  return sendJson({
    pending: rows.map((p) => ({
      id: p.id,
      content: p.content,
      imageUrl: p.image_url,
      displayName: p.display_name,
      createdAt: p.created_at,
    })),
  });
}

// PATCH /api/admin/community/posts/:id (approve or reject)
export async function moderatePostController(req: Request, { params }: RouteArgs<{ id: string }>) {
  const post = await posts.findPostById(params.id);
  if (!post) throw notFoundError("Bài viết không tồn tại");

  const input = validateData(moderatePostSchema, await readJson(req));
  await posts.setPostStatus(params.id, input.status);

  await notifications.createNotification(
    post.user_id,
    input.status === "approved" ? "post_approved" : "post_rejected",
    input.status === "approved"
      ? "Bài đăng của bạn đã được duyệt và hiển thị công khai."
      : "Bài đăng của bạn đã bị từ chối (hình ảnh không phù hợp hoặc vi phạm quy định).",
    "/community",
  );

  return sendJson({ ok: true, status: input.status });
}

// DELETE /api/admin/community/posts/:id
export async function deletePostController(_req: Request, { params }: RouteArgs<{ id: string }>) {
  const post = await posts.findPostById(params.id);
  if (!post) throw notFoundError("Bài viết không tồn tại");
  await posts.deletePost(params.id);
  return sendJson({ ok: true });
}
