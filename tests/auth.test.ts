import { beforeEach, describe, expect, it } from "vitest";
import { layHopThuDi } from "@/lib/mailer";
import { layCoSoDuLieu } from "@/lib/db";
import { goiApi, taoQuanTri, khoiTaoLaiDb, dangKyNguoiDung, routes, validUser } from "./helpers";

beforeEach(khoiTaoLaiDb);

const dangNhapApi = (identifier: string, password: string, rememberMe?: boolean) =>
  goiApi(routes.login.POST, { method: "POST", body: { identifier, password, rememberMe } });

describe("U-01 Register", () => {
  it("đăng ký thành công: 201, role USER, tự đăng nhập, không lộ mật khẩu", async () => {
    const r = await dangKyNguoiDung();
    expect(r.status).toBe(201);
    expect(r.body.user).toMatchObject({ email: "member@example.com", role: "USER", isLocked: false });
    expect(r.body.accessToken).toBeTruthy();
    expect(r.body.redirectTo).toBe("/");
    expect(JSON.stringify(r.body)).not.toMatch(/password/i);
    const me = await goiApi(routes.me.GET, { token: r.body.accessToken });
    expect(me.status).toBe(200);
  });
  it("lưu mật khẩu dạng hash bcrypt", async () => {
    await dangKyNguoiDung();
    const row = (await (await layCoSoDuLieu()).truyVan<{ h: string }>("SELECT password_hash h FROM users"))[0];
    expect(row.h).toMatch(/^\$2[aby]\$/);
    expect(row.h).not.toContain(validUser.password);
  });
  it("không cho tự đặt role ADMIN (mass assignment)", async () => {
    const r = await goiApi(routes.register.POST, { method: "POST", body: { ...validUser, role: "ADMIN" } });
    expect(r.status).toBe(201);
    expect(r.body.user.role).toBe("USER");
  });
  it("trùng email (không phân biệt hoa thường) -> 409", async () => {
    await dangKyNguoiDung();
    const r = await dangKyNguoiDung({ username: "other", email: "MEMBER@example.com" });
    expect(r.status).toBe(409);
    expect(r.body.error.code).toBe("EMAIL_TAKEN");
  });
  it("trùng username -> 409", async () => {
    await dangKyNguoiDung();
    const r = await dangKyNguoiDung({ email: "other@example.com", username: "MEMBER1" });
    expect(r.status).toBe(409);
    expect(r.body.error.code).toBe("USERNAME_TAKEN");
  });
  it.each([
    ["email sai", { email: "abc" }, "email"],
    ["mật khẩu yếu", { password: "abc" }, "password"],
    ["username ngắn", { username: "ab" }, "username"],
    ["thiếu tên hiển thị", { displayName: "" }, "displayName"],
  ])("validate: %s -> 400", async (_n, over, field) => {
    const r = await dangKyNguoiDung(over);
    expect(r.status).toBe(400);
    expect(r.body.error.code).toBe("VALIDATION_ERROR");
    expect(r.body.error.details.map((d: { field: string }) => d.field)).toContain(field);
  });
  it("JSON hỏng -> 400 INVALID_JSON", async () => {
    const r = await goiApi(routes.register.POST, { method: "POST", rawBody: "{oops" });
    expect(r.status).toBe(400);
    expect(r.body.error.code).toBe("INVALID_JSON");
  });
});

describe("U-02 Login", () => {
  beforeEach(async () => { await dangKyNguoiDung(); });

  it("đăng nhập bằng email hoặc username", async () => {
    expect((await dangNhapApi("member@example.com", validUser.password)).status).toBe(200);
    expect((await dangNhapApi("Member1", validUser.password)).status).toBe(200);
  });
  it("sai mật khẩu và user không tồn tại cùng trả 401 giống nhau", async () => {
    const a = await dangNhapApi("member@example.com", "WrongPass1");
    const b = await dangNhapApi("ghost@example.com", "WrongPass1");
    expect(a.status).toBe(401);
    expect(b.status).toBe(401);
    expect(a.body).toEqual(b.body);
  });
  it("không Remember me -> không có refresh token", async () => {
    const r = await dangNhapApi("member1", validUser.password, false);
    expect(r.body.refreshToken).toBeUndefined();
  });
  it("Remember me -> có refresh token", async () => {
    const r = await dangNhapApi("member1", validUser.password, true);
    expect(r.body.refreshToken).toBeTruthy();
  });
  it("tài khoản bị khóa -> 403 ACCOUNT_LOCKED (mật khẩu đúng)", async () => {
    await (await layCoSoDuLieu()).truyVan("UPDATE users SET is_locked=TRUE");
    const r = await dangNhapApi("member1", validUser.password);
    expect(r.status).toBe(403);
    expect(r.body.error.code).toBe("ACCOUNT_LOCKED");
  });
  it("tài khoản khóa + sai mật khẩu -> 401 (không lộ trạng thái khóa)", async () => {
    await (await layCoSoDuLieu()).truyVan("UPDATE users SET is_locked=TRUE");
    expect((await dangNhapApi("member1", "WrongPass1")).status).toBe(401);
  });
  it("Admin đăng nhập -> redirect Dashboard", async () => {
    await taoQuanTri();
    const r = await dangNhapApi("admin1", "Admin12345");
    expect(r.body.user.role).toBe("ADMIN");
    expect(r.body.redirectTo).toBe("/admin/dashboard");
  });
  it("thiếu trường -> 400", async () => {
    const r = await goiApi(routes.login.POST, { method: "POST", body: { identifier: "x" } });
    expect(r.status).toBe(400);
  });
});

describe("U-03 Logout & refresh token", () => {
  it("logout hủy phiên: token cũ bị 401 SESSION_REVOKED", async () => {
    const { body } = await dangKyNguoiDung();
    const out = await goiApi(routes.logout.POST, { method: "POST", token: body.accessToken });
    expect(out.status).toBe(200);
    const me = await goiApi(routes.me.GET, { token: body.accessToken });
    expect(me.status).toBe(401);
    expect(me.body.error.code).toBe("SESSION_REVOKED");
  });
  it("logout vô hiệu hóa luôn refresh token", async () => {
    await dangKyNguoiDung();
    const l = await dangNhapApi("member1", validUser.password, true);
    await goiApi(routes.logout.POST, { method: "POST", token: l.body.accessToken });
    const r = await goiApi(routes.refresh.POST, { method: "POST", body: { refreshToken: l.body.refreshToken } });
    expect(r.status).toBe(401);
  });
  it("logout một thiết bị không ảnh hưởng thiết bị khác", async () => {
    await dangKyNguoiDung();
    const a = await dangNhapApi("member1", validUser.password);
    const b = await dangNhapApi("member1", validUser.password);
    await goiApi(routes.logout.POST, { method: "POST", token: a.body.accessToken });
    expect((await goiApi(routes.me.GET, { token: b.body.accessToken })).status).toBe(200);
  });
  it("refresh: cấp access mới, xoay vòng refresh token (token cũ dùng lại -> 401)", async () => {
    await dangKyNguoiDung();
    const l = await dangNhapApi("member1", validUser.password, true);
    const r1 = await goiApi(routes.refresh.POST, { method: "POST", body: { refreshToken: l.body.refreshToken } });
    expect(r1.status).toBe(200);
    expect(r1.body.refreshToken).not.toBe(l.body.refreshToken);
    expect((await goiApi(routes.me.GET, { token: r1.body.accessToken })).status).toBe(200);
    const replay = await goiApi(routes.refresh.POST, { method: "POST", body: { refreshToken: l.body.refreshToken } });
    expect(replay.status).toBe(401);
  });
  it("refresh hết hạn -> 401", async () => {
    await dangKyNguoiDung();
    const l = await dangNhapApi("member1", validUser.password, true);
    await (await layCoSoDuLieu()).truyVan("UPDATE sessions SET refresh_expires_at=$1", [new Date(Date.now() - 1000)]);
    const r = await goiApi(routes.refresh.POST, { method: "POST", body: { refreshToken: l.body.refreshToken } });
    expect(r.status).toBe(401);
  });
  it("refresh bị từ chối khi tài khoản bị khóa", async () => {
    await dangKyNguoiDung();
    const l = await dangNhapApi("member1", validUser.password, true);
    await (await layCoSoDuLieu()).truyVan("UPDATE users SET is_locked=TRUE");
    const r = await goiApi(routes.refresh.POST, { method: "POST", body: { refreshToken: l.body.refreshToken } });
    expect(r.status).toBe(403);
  });
  it("logout không token -> 401 TOKEN_MISSING", async () => {
    const r = await goiApi(routes.logout.POST, { method: "POST" });
    expect(r.status).toBe(401);
    expect(r.body.error.code).toBe("TOKEN_MISSING");
  });
});

describe("U-04 Change Password", () => {
  it("đổi thành công: đăng nhập được bằng mật khẩu mới, mật khẩu cũ thì không", async () => {
    const { body } = await dangKyNguoiDung();
    const r = await goiApi(routes.changePw.POST, {
      method: "POST", token: body.accessToken, body: { oldPassword: validUser.password, newPassword: "NewPassw0rd" },
    });
    expect(r.status).toBe(200);
    expect((await dangNhapApi("member1", "NewPassw0rd")).status).toBe(200);
    expect((await dangNhapApi("member1", validUser.password)).status).toBe(401);
  });
  it("sai mật khẩu cũ -> 400", async () => {
    const { body } = await dangKyNguoiDung();
    const r = await goiApi(routes.changePw.POST, {
      method: "POST", token: body.accessToken, body: { oldPassword: "Nope12345", newPassword: "NewPassw0rd" },
    });
    expect(r.status).toBe(400);
    expect(r.body.error.code).toBe("OLD_PASSWORD_INCORRECT");
  });
  it("mật khẩu mới yếu hoặc trùng cũ -> 400", async () => {
    const { body } = await dangKyNguoiDung();
    const weak = await goiApi(routes.changePw.POST, {
      method: "POST", token: body.accessToken, body: { oldPassword: validUser.password, newPassword: "weak" },
    });
    expect(weak.status).toBe(400);
    const same = await goiApi(routes.changePw.POST, {
      method: "POST", token: body.accessToken, body: { oldPassword: validUser.password, newPassword: validUser.password },
    });
    expect(same.body.error.code).toBe("PASSWORD_UNCHANGED");
  });
  it("thu hồi các phiên khác nhưng giữ phiên hiện tại", async () => {
    await dangKyNguoiDung();
    const a = await dangNhapApi("member1", validUser.password);
    const b = await dangNhapApi("member1", validUser.password);
    await goiApi(routes.changePw.POST, {
      method: "POST", token: a.body.accessToken, body: { oldPassword: validUser.password, newPassword: "NewPassw0rd" },
    });
    expect((await goiApi(routes.me.GET, { token: a.body.accessToken })).status).toBe(200);
    expect((await goiApi(routes.me.GET, { token: b.body.accessToken })).status).toBe(401);
  });
  it("chưa đăng nhập -> 401", async () => {
    const r = await goiApi(routes.changePw.POST, { method: "POST", body: { oldPassword: "a", newPassword: "b" } });
    expect(r.status).toBe(401);
  });
});

describe("U-05 Reset Password", () => {
  beforeEach(async () => { await dangKyNguoiDung(); });
  const quenMkApi = (email: string) => goiApi(routes.forgot.POST, { method: "POST", body: { email } });
  const datLaiMkApi = (token: string, newPassword: string) =>
    goiApi(routes.reset.POST, { method: "POST", body: { token, newPassword } });

  it("email tồn tại: gửi mail chứa link + token", async () => {
    const r = await quenMkApi("member@example.com");
    expect(r.status).toBe(200);
    expect(layHopThuDi()).toHaveLength(1);
    expect(layHopThuDi()[0].body).toContain(r.body.devResetToken);
  });
  it("email không tồn tại: cùng thông báo, không gửi mail (chống dò email)", async () => {
    const ok = await quenMkApi("member@example.com");
    const no = await quenMkApi("ghost@example.com");
    expect(no.status).toBe(200);
    expect(no.body.message).toBe(ok.body.message);
    expect(layHopThuDi()).toHaveLength(1);
    expect(no.body.devResetToken).toBeUndefined();
  });
  it("đặt lại thành công, token chỉ dùng được 1 lần", async () => {
    const { body } = await quenMkApi("member@example.com");
    expect((await datLaiMkApi(body.devResetToken, "BrandNew123")).status).toBe(200);
    expect((await dangNhapApi("member1", "BrandNew123")).status).toBe(200);
    const again = await datLaiMkApi(body.devResetToken, "AnotherNew123");
    expect(again.status).toBe(400);
    expect(again.body.error.code).toBe("RESET_TOKEN_INVALID");
  });
  it("token sai / hết hạn -> 400", async () => {
    expect((await datLaiMkApi("x".repeat(40), "BrandNew123")).status).toBe(400);
    const { body } = await quenMkApi("member@example.com");
    await (await layCoSoDuLieu()).truyVan("UPDATE password_reset_tokens SET expires_at=$1", [new Date(Date.now() - 1000)]);
    expect((await datLaiMkApi(body.devResetToken, "BrandNew123")).status).toBe(400);
  });
  it("yêu cầu mới vô hiệu token cũ", async () => {
    const first = await quenMkApi("member@example.com");
    const second = await quenMkApi("member@example.com");
    expect((await datLaiMkApi(first.body.devResetToken, "BrandNew123")).status).toBe(400);
    expect((await datLaiMkApi(second.body.devResetToken, "BrandNew123")).status).toBe(200);
  });
  it("mật khẩu mới yếu -> 400 và token vẫn dùng được", async () => {
    const { body } = await quenMkApi("member@example.com");
    expect((await datLaiMkApi(body.devResetToken, "weak")).status).toBe(400);
    expect((await datLaiMkApi(body.devResetToken, "BrandNew123")).status).toBe(200);
  });
  it("đặt lại mật khẩu thu hồi mọi phiên đăng nhập", async () => {
    const l = await dangNhapApi("member1", validUser.password);
    const { body } = await quenMkApi("member@example.com");
    await datLaiMkApi(body.devResetToken, "BrandNew123");
    expect((await goiApi(routes.me.GET, { token: l.body.accessToken })).status).toBe(401);
  });
  it("token trong DB chỉ lưu dạng hash", async () => {
    const { body } = await quenMkApi("member@example.com");
    const row = (await (await layCoSoDuLieu()).truyVan<{ h: string }>("SELECT token_hash h FROM password_reset_tokens"))[0];
    expect(row.h).not.toBe(body.devResetToken);
  });
});

describe("Xác thực token ở endpoint bảo vệ", () => {
  it.each([
    ["không có header", undefined],
    ["token rác", "garbage.token.value"],
  ])("%s -> 401", async (_n, token) => {
    const r = await goiApi(routes.me.GET, { token });
    expect(r.status).toBe(401);
  });
  it("header sai scheme -> 401", async () => {
    const req = new Request("http://localhost/api/auth/me", { headers: { authorization: "Basic abc" } });
    const res = await routes.me.GET(req);
    expect(res.status).toBe(401);
  });
});
