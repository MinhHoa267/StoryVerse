// POST /api/auth/register → U-01 Register (new user, no auth required)
import { publicRoute } from "@/lib/http";
import { registerController } from "@/controllers/authController";

export const POST = publicRoute(registerController);
