// GET /api/admin/community/posts → moderation queue: posts awaiting approval (feature #12, Admin only)
import { withAuth } from "@/lib/guard";
import { listPendingPostsController } from "@/controllers/adminCommunityController";

export const GET = withAuth(listPendingPostsController, { roles: ["ADMIN"] });
