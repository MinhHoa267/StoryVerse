// POST /api/auth/logout → U-03 Logout (User, Admin)
import { withAuth } from "@/lib/guard";
import { logoutController } from "@/controllers/authController";

export const POST = withAuth(logoutController, { roles: ["USER", "ADMIN"] });
