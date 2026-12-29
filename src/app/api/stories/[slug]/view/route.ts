// POST /api/stories/[slug]/view — public, không cần đăng nhập: +1 lượt xem
// mỗi khi người đọc mở trang chi tiết truyện. Trả về { views } (đã format sẵn
// kiểu "12,4k") để client cập nhật số hiển thị ngay mà không cần fetch lại.
import { sendErrorResponse } from "@/lib/http";
import { incrementStoryViewController } from "@/controllers/storyController";

export async function POST(_req: Request, ctx: { params: Promise<{ slug: string }> }) {
  try {
    const { slug } = await ctx.params;
    return await incrementStoryViewController(slug);
  } catch (e) {
    return sendErrorResponse(e);
  }
}
