// PATCH /api/admin/community/posts/:id -> approve or reject a pending post, with the
// image moderation the user asked for (feature #12, Admin only). Notifies the author.
import { withAuth } from "@/lib/guard";
import { sendJson, readJson } from "@/lib/http";
import { notFoundError } from "@/lib/errors";
import { validateData, moderatePostSchema } from "@/lib/validation";
import * as posts from "@/lib/repositories/posts";
import * as notifications from "@/lib/repositories/notifications";

export const PATCH = withAuth<{ id: string }>(
  async (req, { params }) => {
    const post = await posts.findPostById(params.id);
    if (!post) throw notFoundError("Post does not exist");

    const input = validateData(moderatePostSchema, await readJson(req));
    await posts.setPostStatus(params.id, input.status);

    await notifications.createNotification(
      post.user_id,
      input.status === "approved" ? "post_approved" : "post_rejected",
      input.status === "approved"
        ? "Bài đăng của bạn đã được duyệt và hiển thị công khai."
        : "Bài đăng của bạn đã bị từ chối (hình ảnh không phù hợp hoặc vi phạm quy định).",
      "/cong-close",
    );

    return sendJson({ ok: true, status: input.status });
  },
  { roles: ["ADMIN"] },
);

export const DELETE = withAuth<{ id: string }>(
  async (_req, { params }) => {
    const post = await posts.findPostById(params.id);
    if (!post) throw notFoundError("Post does not exist");
    await posts.deletePost(params.id);
    return sendJson({ ok: true });
  },
  { roles: ["ADMIN"] },
);
