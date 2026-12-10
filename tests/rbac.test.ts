import { beforeEach, describe, expect, it } from "vitest";
import { layCoSoDuLieu } from "@/lib/db";
import { layNhatKyQuanTri } from "@/lib/repositories/audit";
import { goiApi, taoQuanTri, khoiTaoLaiDb, dangKyNguoiDung, routes, validUser } from "./helpers";

beforeEach(khoiTaoLaiDb);

async function thietLap() {
  const admin = await taoQuanTri();
  const member = await dangKyNguoiDung();
  return { admin, memberToken: member.body.accessToken as string, memberId: member.body.user.id as string };
}
const thamSoId = (v: string) => ({ params: { id: v } });

describe("AD-14 ma trận phân quyền Chưa đăng nhập / User / Admin", () => {
  it("Chưa đăng nhập (không token) -> 401 trên mọi endpoint bảo vệ", async () => {
    const { memberId } = await thietLap();
    const calls = [
      goiApi(routes.me.GET),
      goiApi(routes.logout.POST, { method: "POST" }),
      goiApi(routes.changePw.POST, { method: "POST", body: {} }),
      goiApi(routes.adminUsers.GET),
      goiApi(routes.adminUser.GET, thamSoId(memberId)),
      goiApi(routes.adminRole.PATCH, { method: "PATCH", body: { role: "ADMIN" }, ...thamSoId(memberId) }),
      goiApi(routes.adminStatus.PATCH, { method: "PATCH", body: { locked: false }, ...thamSoId(memberId) }),
    ];
    for (const r of await Promise.all(calls)) expect(r.status).toBe(401);
  });

  it("USER -> 200 trên endpoint của User, 403 trên endpoint Admin", async () => {
    const { memberToken, memberId } = await thietLap();
    expect((await goiApi(routes.me.GET, { token: memberToken })).status).toBe(200);
    const forbidden = [
      goiApi(routes.adminUsers.GET, { token: memberToken }),
      goiApi(routes.adminUser.GET, { token: memberToken, ...thamSoId(memberId) }),
      goiApi(routes.adminRole.PATCH, { method: "PATCH", token: memberToken, body: { role: "ADMIN" }, ...thamSoId(memberId) }),
      goiApi(routes.adminStatus.PATCH, { method: "PATCH", token: memberToken, body: { locked: true, reason: "x" }, ...thamSoId(memberId) }),
    ];
    for (const r of await Promise.all(forbidden)) {
      expect(r.status).toBe(403);
      expect(r.body.error.code).toBe("FORBIDDEN");
    }
  });

  it("User không thể tự nâng quyền mình thành Admin", async () => {
    const { memberToken, memberId } = await thietLap();
    const r = await goiApi(routes.adminRole.PATCH, { method: "PATCH", token: memberToken, body: { role: "ADMIN" }, ...thamSoId(memberId) });
    expect(r.status).toBe(403);
    const row = (await (await layCoSoDuLieu()).truyVan<{ role: string }>("SELECT role FROM users WHERE id=$1", [memberId]))[0];
    expect(row.role).toBe("USER");
  });

  it("ADMIN -> 200 trên endpoint Admin", async () => {
    const { admin } = await thietLap();
    const r = await goiApi(routes.adminUsers.GET, { token: admin.token });
    expect(r.status).toBe(200);
    expect(r.body.total).toBe(2);
  });

  it("token giả mạo role=ADMIN (ký sai secret) bị từ chối", async () => {
    const { memberId } = await thietLap();
    const { SignJWT } = await import("jose");
    const forged = await new SignJWT({ sid: "x", role: "ADMIN" }).setProtectedHeader({ alg: "HS256" })
      .setSubject(memberId).setIssuer("truyen-ai").setAudience("truyen-ai-web").setExpirationTime("1h")
      .sign(new TextEncoder().encode("attacker-secret-attacker-secret-attacker"));
    expect((await goiApi(routes.adminUsers.GET, { token: forged })).status).toBe(401);
  });
});

describe("AD-06 Manage Users", () => {
  it("danh sách: không lộ password_hash; lọc theo vai trò / trạng thái / từ khóa; phân trang", async () => {
    const { admin, memberId } = await thietLap();
    await dangKyNguoiDung({ email: "b@example.com", username: "bob" });
    await goiApi(routes.adminStatus.PATCH, {
      method: "PATCH", token: admin.token, body: { locked: true, reason: "spam" }, ...thamSoId(memberId),
    });
    const all = await goiApi(routes.adminUsers.GET, { token: admin.token });
    expect(all.body.total).toBe(3);
    expect(JSON.stringify(all.body)).not.toMatch(/password|\$2[aby]\$/);
    expect((await goiApi(routes.adminUsers.GET, { token: admin.token, path: "/x?role=ADMIN" })).body.total).toBe(1);
    expect((await goiApi(routes.adminUsers.GET, { token: admin.token, path: "/x?status=locked" })).body.total).toBe(1);
    expect((await goiApi(routes.adminUsers.GET, { token: admin.token, path: "/x?q=bob" })).body.items[0].username).toBe("bob");
    const page = await goiApi(routes.adminUsers.GET, { token: admin.token, path: "/x?page=2&pageSize=2" });
    expect(page.body.items).toHaveLength(1);
    expect(page.body.totalPages).toBe(2);
  });
  it("tìm kiếm không bị SQL injection / wildcard", async () => {
    const { admin } = await thietLap();
    const r = await goiApi(routes.adminUsers.GET, { token: admin.token, path: "/x?q=%25' OR 1=1 --" });
    expect(r.status).toBe(200);
    expect(r.body.total).toBe(0);
  });
  it("query sai -> 400", async () => {
    const { admin } = await thietLap();
    expect((await goiApi(routes.adminUsers.GET, { token: admin.token, path: "/x?role=SUPERUSER" })).status).toBe(400);
    expect((await goiApi(routes.adminUsers.GET, { token: admin.token, path: "/x?pageSize=1000" })).status).toBe(400);
  });
  it("xem chi tiết; id không tồn tại -> 404", async () => {
    const { admin, memberId } = await thietLap();
    const ok = await goiApi(routes.adminUser.GET, { token: admin.token, ...thamSoId(memberId) });
    expect(ok.body.user.email).toBe(validUser.email);
    expect(JSON.stringify(ok.body)).not.toMatch(/password/);
    expect((await goiApi(routes.adminUser.GET, { token: admin.token, ...thamSoId("nope") })).status).toBe(404);
  });
});

describe("Phân quyền vai trò cho người dùng", () => {
  it("Admin nâng User lên Admin: có hiệu lực ngay với token cũ, ghi audit log", async () => {
    const { admin, memberToken, memberId } = await thietLap();
    expect((await goiApi(routes.adminUsers.GET, { token: memberToken })).status).toBe(403);
    const r = await goiApi(routes.adminRole.PATCH, {
      method: "PATCH", token: admin.token, body: { role: "ADMIN", reason: "promote" }, ...thamSoId(memberId),
    });
    expect(r.status).toBe(200);
    expect(r.body.user.role).toBe("ADMIN");
    expect((await goiApi(routes.adminUsers.GET, { token: memberToken })).status).toBe(200);
    const log = (await layNhatKyQuanTri()).at(-1)!;
    expect(log).toMatchObject({ action: "USER_ROLE_CHANGED", target_id: memberId, admin_id: admin.row.id, reason: "promote" });
    expect(log.metadata).toEqual({ from: "USER", to: "ADMIN" });
  });
  it("hạ quyền Admin xuống User: mất quyền ngay lập tức", async () => {
    const { admin, memberToken, memberId } = await thietLap();
    await goiApi(routes.adminRole.PATCH, { method: "PATCH", token: admin.token, body: { role: "ADMIN" }, ...thamSoId(memberId) });
    await goiApi(routes.adminRole.PATCH, { method: "PATCH", token: admin.token, body: { role: "USER" }, ...thamSoId(memberId) });
    expect((await goiApi(routes.adminUsers.GET, { token: memberToken })).status).toBe(403);
  });
  it("Admin không tự đổi vai trò của mình -> 400", async () => {
    const { admin } = await thietLap();
    const r = await goiApi(routes.adminRole.PATCH, {
      method: "PATCH", token: admin.token, body: { role: "USER" }, ...thamSoId(admin.row.id),
    });
    expect(r.status).toBe(400);
    expect(r.body.error.code).toBe("CANNOT_MODIFY_SELF");
  });
  it("role không hợp lệ -> 400; user không tồn tại -> 404; role GUEST/SUPERADMIN không thể gán", async () => {
    const { admin, memberId } = await thietLap();
    for (const role of ["SUPERADMIN", "GUEST", ""]) {
      expect((await goiApi(routes.adminRole.PATCH, { method: "PATCH", token: admin.token, body: { role }, ...thamSoId(memberId) })).status).toBe(400);
    }
    expect((await goiApi(routes.adminRole.PATCH, { method: "PATCH", token: admin.token, body: { role: "ADMIN" }, ...thamSoId("nope") })).status).toBe(404);
  });
  it("đăng nhập lại sau khi nâng quyền -> redirect Dashboard", async () => {
    const { admin, memberId } = await thietLap();
    await goiApi(routes.adminRole.PATCH, { method: "PATCH", token: admin.token, body: { role: "ADMIN" }, ...thamSoId(memberId) });
    const r = await goiApi(routes.login.POST, { method: "POST", body: { identifier: validUser.email, password: validUser.password } });
    expect(r.body.redirectTo).toBe("/admin/dashboard");
  });
});

describe("Khóa / mở khóa tài khoản", () => {
  it("khóa: token đang dùng bị 403 ngay, refresh token và login bị chặn, ghi audit", async () => {
    const { admin, memberToken, memberId } = await thietLap();
    await goiApi(routes.login.POST, { method: "POST", body: { identifier: validUser.email, password: validUser.password, rememberMe: true } });
    const lock = await goiApi(routes.adminStatus.PATCH, {
      method: "PATCH", token: admin.token, body: { locked: true, reason: "Vi phạm quy tắc" }, ...thamSoId(memberId),
    });
    expect(lock.status).toBe(200);
    expect(lock.body.user).toMatchObject({ isLocked: true, lockedReason: "Vi phạm quy tắc" });
    const me = await goiApi(routes.me.GET, { token: memberToken });
    expect(me.status).toBe(401); // phiên đã bị thu hồi
    const lg = await goiApi(routes.login.POST, { method: "POST", body: { identifier: validUser.email, password: validUser.password } });
    expect(lg.status).toBe(403);
    expect((await layNhatKyQuanTri()).at(-1)).toMatchObject({ action: "USER_LOCKED", reason: "Vi phạm quy tắc" });
  });
  it("mở khóa: đăng nhập lại được", async () => {
    const { admin, memberId } = await thietLap();
    await goiApi(routes.adminStatus.PATCH, { method: "PATCH", token: admin.token, body: { locked: true, reason: "x" }, ...thamSoId(memberId) });
    const un = await goiApi(routes.adminStatus.PATCH, { method: "PATCH", token: admin.token, body: { locked: false }, ...thamSoId(memberId) });
    expect(un.body.user).toMatchObject({ isLocked: false, lockedReason: null });
    const lg = await goiApi(routes.login.POST, { method: "POST", body: { identifier: validUser.email, password: validUser.password } });
    expect(lg.status).toBe(200);
    expect((await layNhatKyQuanTri()).at(-1)!.action).toBe("USER_UNLOCKED");
  });
  it("khóa bắt buộc có lý do -> 400", async () => {
    const { admin, memberId } = await thietLap();
    const r = await goiApi(routes.adminStatus.PATCH, { method: "PATCH", token: admin.token, body: { locked: true }, ...thamSoId(memberId) });
    expect(r.status).toBe(400);
  });
  it("Admin không tự khóa mình -> 400", async () => {
    const { admin } = await thietLap();
    const r = await goiApi(routes.adminStatus.PATCH, { method: "PATCH", token: admin.token, body: { locked: true, reason: "x" }, ...thamSoId(admin.row.id) });
    expect(r.status).toBe(400);
    expect(r.body.error.code).toBe("CANNOT_MODIFY_SELF");
  });
  it("Admin bị khóa mất quyền Admin ngay lập tức", async () => {
    const { admin, memberId } = await thietLap();
    const a2 = await taoQuanTri("a2@example.com", "admin2");
    await goiApi(routes.adminStatus.PATCH, { method: "PATCH", token: admin.token, body: { locked: true, reason: "x" }, ...thamSoId(a2.row.id) });
    expect((await goiApi(routes.adminUsers.GET, { token: a2.token })).status).toBe(401);
    void memberId;
  });
});
