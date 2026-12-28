// GET /api/stories/[slug] → 1 truyện thật (DB) kèm toàn bộ chương — public, không cần đăng nhập.
// Dùng làm fallback ở các trang chi tiết/đọc/nghe truyện khi slug không có
// trong danh sách truyện mẫu tĩnh (mockStories.ts).
import { sendErrorResponse } from "@/lib/http";
import { getPublicStoryController } from "@/controllers/storyController";

export async function GET(_req: Request, ctx: { params: Promise<{ slug: string }> }) {
  try {
    const { slug } = await ctx.params;
    return await getPublicStoryController(slug);
  } catch (e) {
    return sendErrorResponse(e);
  }
}
