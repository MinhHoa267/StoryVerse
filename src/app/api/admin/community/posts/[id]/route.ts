// PATCH /api/admin/community/posts/:id -> approve or reject a pending post, with the
// image moderation the user asked for (feature #12, Admin only). Notifies the author.
import { baoVeBangXacThuc } from "@/lib/guard";
import { traJson, docJson } from "@/lib/http";
import { loiKhongTimThay } from "@/lib/errors";
import { kiemTraDuLieu, moderatePostSchema } from "@/lib/validation";
import * as posts from "@/lib/repositories/posts";
import * as notifications from "@/lib/repositories/notifications";

export const PATCH = baoVeBangXacThuc<{ id: string }>(
  async (req, { params }) => {
    const post = await posts.findPostById(params.id);
    if (!post) throw loiKhongTimThay("Post does not exist");

    const input = kiemTraDuLieu(moderatePostSchema, await docJson(req));
    await posts.setPostStatus(params.id, input.status);

    await notifications.createNotification(
      post.user_id,
      input.status === "approved" ? "post_approved" : "post_rejected",
      input.status === "approved"
        ? "Bài đăng của bạn đã được duyệt và hiển thị công khai."
        : "Bài đăng của bạn đã bị từ chối (hình ảnh không phù hợp hoặc vi phạm quy định).",
      "/cong-dong",
    );

    return traJson({ ok: true, status: input.status });
  },
  { roles: ["ADMIN"] },
);

export const DELETE = baoVeBangXacThuc<{ id: string }>(
  async (_req, { params }) => {
    const post = await posts.findPostById(params.id);
    if (!post) throw loiKhongTimThay("Post does not exist");
    await posts.deletePost(params.id);
    return traJson({ ok: true });
  },
  { roles: ["ADMIN"] },
);
