// POST /api/auth/refresh → "remember me": exchange a refresh token for a new access token
import { publicRoute } from "@/lib/http";
import { refreshController } from "@/controllers/authController";

export const POST = publicRoute(refreshController);
