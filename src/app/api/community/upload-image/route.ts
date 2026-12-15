// POST /api/community/upload-image (multipart/form-data, field "file") → feature #12.
// Saves the image to public/uploads/posts/ and returns its public URL.
import { withAuth } from "@/lib/guard";
import { uploadPostImageController } from "@/controllers/communityController";

export const POST = withAuth(uploadPostImageController);
