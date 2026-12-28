// POST /api/admin/stories → tạo truyện mới (kèm nhiều chương) — Admin only.
// GET  /api/admin/stories → danh sách truyện thật (DB) cho trang "Quản lý truyện" — Admin only.
import { withAuth } from "@/lib/guard";
import { createStoryController, adminListStoriesController } from "@/controllers/storyController";

export const POST = withAuth(createStoryController, { roles: ["ADMIN"] });
export const GET = withAuth(adminListStoriesController, { roles: ["ADMIN"] });
