// GET /api/stories → danh sách truyện thật (DB, do Admin thêm) — public, ai cũng gọi được.
// Trang client sẽ gộp (merge) danh sách này với truyện mẫu tĩnh trong mockStories.ts.
import { publicRoute } from "@/lib/http";
import { listPublicStoriesController } from "@/controllers/storyController";

export const GET = publicRoute(listPublicStoriesController);
