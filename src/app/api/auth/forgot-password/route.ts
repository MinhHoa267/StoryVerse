// POST /api/auth/forgot-password → U-05 Reset password (step 1: request email)
import { publicRoute } from "@/lib/http";
import { forgotPasswordController } from "@/controllers/authController";

export const POST = publicRoute(forgotPasswordController);
