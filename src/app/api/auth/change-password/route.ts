// POST /api/auth/change-password → U-04 Change password (User, Admin)
import { withAuth } from "@/lib/guard";
import { changePasswordController } from "@/controllers/authController";

export const POST = withAuth(changePasswordController, { roles: ["USER", "ADMIN"] });
