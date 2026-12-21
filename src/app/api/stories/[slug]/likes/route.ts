// GET /api/stories/:slug/likes → { count, likedByMe } (feature #4)
//
// "Thích" không còn là hành động riêng nữa — bấm "Yêu thích" (POST/DELETE
// /api/library/favorites) giờ đồng thời cộng/trừ lượt thích công khai, nên
// endpoint này chỉ còn dùng để đọc, không có POST toggle riêng nữa.
import { withAuth } from "@/lib/guard";
import { getStoryLikesController } from "@/controllers/storySocialController";

export const GET = withAuth<{ slug: string }>(getStoryLikesController);
