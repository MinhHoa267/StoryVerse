// Layout gốc (root layout) — bắt buộc phải có trong Next.js App Router.
// Mọi trang trong src/app đều được bọc bởi layout này.
import type { Metadata } from "next";
import "./globals.css"; // Nạp CSS toàn cục (biến màu, reset, v.v.)
import { SITE_THEME_INIT_SCRIPT } from "@/lib/siteTheme";

// Thông tin hiển thị trên tab trình duyệt
export const metadata: Metadata = {
  title: "StoryVerse — Đọc truyện cùng giọng đọc AI",
  description: "Nền tảng đọc truyện có giọng đọc AI, đăng ký/đăng nhập và phân quyền USER/ADMIN",
};

// children là nội dung của từng trang (page.tsx) được truyền vào đây
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="vi">
      <head>
        {/* Set data-theme="dark" trước khi paint để tránh nháy sáng->tối khi
            người dùng đã chọn giao diện tối từ trước (xem src/lib/siteTheme.ts) */}
        <script dangerouslySetInnerHTML={{ __html: SITE_THEME_INIT_SCRIPT }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
