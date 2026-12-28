// PATCH /api/admin/stories/[id]/visibility (body: { hidden: boolean }) → Admin only.
// "Ẩn" một truyện: vẫn còn trong bảng, chỉ biến mất khỏi API công khai.
import { withAuth } from "@/lib/guard";
import { setStoryHiddenController } from "@/controllers/storyController";

export const PATCH = withAuth<{ id: string }>(setStoryHiddenController, { roles: ["ADMIN"] });
