// GET /api/stories/hot → top 5 truyện "hot" nhất (lượt yêu thích + độ mới) —
// public, không cần đăng nhập (dùng để trang trí nền màn hình Đăng nhập).
import { publicRoute } from "@/lib/http";
import { listHotStoriesController } from "@/controllers/storyController";

export const GET = publicRoute(listHotStoriesController);
