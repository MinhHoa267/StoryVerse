// POST /api/auth/login → U-02 Login (User, Admin)
import { publicRoute } from "@/lib/http";
import { loginController } from "@/controllers/authController";

export const POST = publicRoute(loginController);
