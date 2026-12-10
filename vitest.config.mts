import { defineConfig } from "vitest/config";
import path from "node:path";

export default defineConfig({
  resolve: { alias: { "@": path.resolve(__dirname, "src") } },
  test: {
    environment: "node",
    include: ["tests/**/*.test.ts"],
    // Các file test dùng chung 1 DB (Postgres thật) nên chạy lần lượt, tránh TRUNCATE đè dữ liệu của nhau
    fileParallelism: false,
    env: {
      JWT_SECRET: "test-secret-test-secret-test-secret-123456",
      // Mặc định test chạy trên PGlite (Postgres trong bộ nhớ). Muốn test trên Postgres thật: TEST_DATABASE_URL=postgres://...
      DATABASE_URL: process.env.TEST_DATABASE_URL ?? "pglite://memory",
      BCRYPT_ROUNDS: "4",
      EXPOSE_DEV_TOKENS: "true",
    },
  },
});
