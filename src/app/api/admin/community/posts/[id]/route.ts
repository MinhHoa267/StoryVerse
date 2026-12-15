// PATCH  /api/admin/community/posts/:id → approve or reject a pending post (feature #12, Admin only). Notifies the author.
// DELETE /api/admin/community/posts/:id → remove a post (Admin only)
import { withAuth } from "@/lib/guard";
import { moderatePostController, deletePostController } from "@/controllers/adminCommunityController";

export const PATCH = withAuth<{ id: string }>(moderatePostController, { roles: ["ADMIN"] });
export const DELETE = withAuth<{ id: string }>(deletePostController, { roles: ["ADMIN"] });
