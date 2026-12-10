// GET /api/admin/community/posts -> moderation queue: posts awaiting approval (feature #12, Admin only)
import { baoVeBangXacThuc } from "@/lib/guard";
import { traJson } from "@/lib/http";
import * as posts from "@/lib/repositories/posts";

export const GET = baoVeBangXacThuc(
  async () => {
    const rows = await posts.listPendingPosts();
    return traJson({
      pending: rows.map((p) => ({
        id: p.id,
        content: p.content,
        imageUrl: p.image_url,
        displayName: p.display_name,
        createdAt: p.created_at,
      })),
    });
  },
  { roles: ["ADMIN"] },
);
