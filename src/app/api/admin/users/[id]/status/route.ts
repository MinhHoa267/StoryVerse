// PATCH /api/admin/users/:id/status → AD-06 Lock / unlock account (Admin only)
import { withAuth } from "@/lib/guard";
import { setLockStatusController } from "@/controllers/adminUserController";

export const PATCH = withAuth<{ id: string }>(setLockStatusController, { roles: ["ADMIN"] });
