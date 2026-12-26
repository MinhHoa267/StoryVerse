// POST /api/stories/:slug/audio/notify-ready (đăng nhập — bất kỳ role nào):
// trình duyệt tự phát hiện 1 chương vừa tạo audio ngầm xong rồi gọi route này,
// server tạo 1 thông báo chuông (notifications) để người dùng bấm vào, điều
// hướng thẳng tới trang nghe của đúng chương đó.
import { withAuth } from "@/lib/guard";
import { notifyAudioReadyController } from "@/controllers/audioController";

export const POST = withAuth<{ slug: string }>(notifyAudioReadyController);
