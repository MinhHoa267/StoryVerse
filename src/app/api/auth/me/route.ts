// GET /api/auth/me → view your own account info (User, Admin)
import { withAuth } from "@/lib/guard";
import { meController } from "@/controllers/authController";

export const GET = withAuth(meController, { roles: ["USER", "ADMIN"] });
