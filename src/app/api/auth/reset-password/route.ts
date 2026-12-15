// POST /api/auth/reset-password → U-05 Reset password (step 2: set new password via email token)
import { publicRoute } from "@/lib/http";
import { resetPasswordController } from "@/controllers/authController";

export const POST = publicRoute(resetPasswordController);
