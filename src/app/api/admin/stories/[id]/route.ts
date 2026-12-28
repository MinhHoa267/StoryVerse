// GET    /api/admin/stories/[id] → 1 truyện kèm chương, đổ vào form Sửa — Admin only.
// PUT    /api/admin/stories/[id] → lưu sửa (thông tin + toàn bộ danh sách chương) — Admin only.
// DELETE /api/admin/stories/[id] → xóa truyện — Admin only.
import { withAuth } from "@/lib/guard";
import { getAdminStoryController, updateStoryController, deleteStoryController } from "@/controllers/storyController";

export const GET = withAuth<{ id: string }>(getAdminStoryController, { roles: ["ADMIN"] });
export const PUT = withAuth<{ id: string }>(updateStoryController, { roles: ["ADMIN"] });
export const DELETE = withAuth<{ id: string }>(deleteStoryController, { roles: ["ADMIN"] });
