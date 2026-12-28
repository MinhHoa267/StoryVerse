// DELETE /api/admin/stories/[id] → xóa 1 truyện (do Admin thêm) — Admin only.
import { withAuth } from "@/lib/guard";
import { deleteStoryController } from "@/controllers/storyController";

export const DELETE = withAuth<{ id: string }>(deleteStoryController, { roles: ["ADMIN"] });
