import { beforeEach, describe, expect, it } from "vitest";
import { bamMatKhau, kiemTraMatKhau } from "@/lib/password";
import { taoTokenNgauNhien, bamSha256, kyTokenTruyCap, xacMinhTokenTruyCap } from "@/lib/tokens";
import { passwordSchema, registerSchema, changeStatusSchema } from "@/lib/validation";
import { coQuyen } from "@/lib/rbac";
import { yeuCauChuSoHuuHoacAdmin, yeuCauVaiTro, type AuthContext } from "@/lib/guard";
import { khoiTaoLaiDb } from "./helpers";
import { SignJWT } from "jose";

beforeEach(khoiTaoLaiDb);

describe("password", () => {
  it("hash khác plaintext và verify đúng/sai", async () => {
    const h = await bamMatKhau("Passw0rd1");
    expect(h).not.toContain("Passw0rd1");
    expect(await kiemTraMatKhau("Passw0rd1", h)).toBe(true);
    expect(await kiemTraMatKhau("wrong", h)).toBe(false);
  });
  it("cùng mật khẩu cho hash khác nhau (salt)", async () => {
    expect(await bamMatKhau("Passw0rd1")).not.toBe(await bamMatKhau("Passw0rd1"));
  });
});

describe("tokens", () => {
  it("ký và xác minh access token", async () => {
    const t = await kyTokenTruyCap({ sub: "u1", sid: "s1", role: "USER" });
    expect(await xacMinhTokenTruyCap(t)).toEqual({ sub: "u1", sid: "s1", role: "USER" });
  });
  it("từ chối token bị sửa", async () => {
    const t = await kyTokenTruyCap({ sub: "u1", sid: "s1", role: "USER" });
    await expect(xacMinhTokenTruyCap(t.slice(0, -3) + "abc")).rejects.toMatchObject({ code: "TOKEN_INVALID", status: 401 });
  });
  it("từ chối token ký bằng secret khác", async () => {
    const bad = await new SignJWT({ sid: "s" }).setProtectedHeader({ alg: "HS256" }).setSubject("u")
      .setIssuer("truyen-ai").setAudience("truyen-ai-web").setExpirationTime("1h")
      .sign(new TextEncoder().encode("another-secret-another-secret-another-1"));
    await expect(xacMinhTokenTruyCap(bad)).rejects.toMatchObject({ code: "TOKEN_INVALID" });
  });
  it("từ chối token hết hạn", async () => {
    const old = await new SignJWT({ sid: "s", role: "USER" }).setProtectedHeader({ alg: "HS256" }).setSubject("u")
      .setIssuer("truyen-ai").setAudience("truyen-ai-web")
      .setIssuedAt(Math.floor(Date.now() / 1000) - 7200).setExpirationTime(Math.floor(Date.now() / 1000) - 3600)
      .sign(new TextEncoder().encode(process.env.JWT_SECRET!));
    await expect(xacMinhTokenTruyCap(old)).rejects.toMatchObject({ code: "TOKEN_EXPIRED" });
  });
  it("từ chối token alg=none", async () => {
    const b64 = (o: object) => Buffer.from(JSON.stringify(o)).toString("base64url");
    const none = `${b64({ alg: "none", typ: "JWT" })}.${b64({ sub: "u", sid: "s", iss: "truyen-ai", aud: "truyen-ai-web" })}.`;
    await expect(xacMinhTokenTruyCap(none)).rejects.toMatchObject({ code: "TOKEN_INVALID" });
  });
  it("opaque token ngẫu nhiên, sha256 ổn định", () => {
    expect(taoTokenNgauNhien()).not.toBe(taoTokenNgauNhien());
    expect(bamSha256("a")).toBe(bamSha256("a"));
    expect(bamSha256("a")).toHaveLength(64);
  });
});

describe("validation", () => {
  it("passwordSchema", () => {
    expect(passwordSchema.safeParse("short1").success).toBe(false);
    expect(passwordSchema.safeParse("onlyletters").success).toBe(false);
    expect(passwordSchema.safeParse("12345678").success).toBe(false);
    expect(passwordSchema.safeParse("a".repeat(73) + "1").success).toBe(false);
    expect(passwordSchema.safeParse("Passw0rdOK").success).toBe(true);
  });
  it("registerSchema chuẩn hóa email và bỏ qua trường role", () => {
    const r = registerSchema.parse({
      email: "  USER@Example.COM ", username: "user_1", displayName: "U", password: "Passw0rd1", role: "ADMIN",
    });
    expect(r.email).toBe("user@example.com");
    expect("role" in r).toBe(false);
  });
  it("registerSchema từ chối username/email sai", () => {
    const base = { email: "a@b.co", username: "ok_name", displayName: "x", password: "Passw0rd1" };
    expect(registerSchema.safeParse({ ...base, email: "nope" }).success).toBe(false);
    expect(registerSchema.safeParse({ ...base, username: "ab" }).success).toBe(false);
    expect(registerSchema.safeParse({ ...base, username: "has space" }).success).toBe(false);
  });
  it("khóa tài khoản bắt buộc có lý do", () => {
    expect(changeStatusSchema.safeParse({ locked: true }).success).toBe(false);
    expect(changeStatusSchema.safeParse({ locked: true, reason: "spam" }).success).toBe(true);
    expect(changeStatusSchema.safeParse({ locked: false }).success).toBe(true);
  });
});

describe("rbac / guard helpers", () => {
  const taoNguCanh = (id: string, role: "USER" | "ADMIN"): AuthContext => ({
    sessionId: "s",
    user: { id, email: "", username: "", displayName: "", role, isLocked: false, lockedReason: null, createdAt: "" },
  });
  it("coQuyen", () => {
    expect(coQuyen("ADMIN", ["ADMIN"])).toBe(true);
    expect(coQuyen("USER", ["ADMIN"])).toBe(false);
  });
  it("yeuCauVaiTro ném 403", () => {
    expect(() => yeuCauVaiTro(taoNguCanh("1", "USER"), "ADMIN")).toThrowError(expect.objectContaining({ status: 403 }));
    expect(() => yeuCauVaiTro(taoNguCanh("1", "ADMIN"), "ADMIN")).not.toThrow();
  });
  it("yeuCauChuSoHuuHoacAdmin: chủ sở hữu hoặc Admin", () => {
    expect(() => yeuCauChuSoHuuHoacAdmin(taoNguCanh("1", "USER"), "1")).not.toThrow();
    expect(() => yeuCauChuSoHuuHoacAdmin(taoNguCanh("2", "ADMIN"), "1")).not.toThrow();
    expect(() => yeuCauChuSoHuuHoacAdmin(taoNguCanh("2", "USER"), "1")).toThrowError(expect.objectContaining({ code: "NOT_OWNER" }));
  });
});
