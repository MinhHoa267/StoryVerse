// GET /api/admin/community/posts -> moderation queue: posts awaiting approval (feature #12, Admin only)
import { withAuth } from "@/lib/guard";
import { sendJson } from "@/lib/http";
import * as posts from "@/lib/repositories/posts";

export const GET = withAuth(
  async () => {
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
  },
  { roles: ["ADMIN"] },
);
