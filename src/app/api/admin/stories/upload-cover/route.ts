// POST /api/admin/stories/upload-cover (multipart/form-data, field "file") → Admin only.
// Lưu ảnh bìa vào public/uploads/stories/ và trả về URL công khai.
import { withAuth } from "@/lib/guard";
import { uploadStoryCoverController } from "@/controllers/storyController";

export const POST = withAuth(uploadStoryCoverController, { roles: ["ADMIN"] });
