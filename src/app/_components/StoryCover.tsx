"use client";

// Ảnh bìa (poster) dùng chung cho mọi nơi hiển thị truyện (trang chủ, danh sách,
// chi tiết, thư viện, nghe truyện, admin...). Nếu ảnh poster chưa có / tải lỗi,
// tự rơi về ô màu + chữ cái đầu như trước đây (không bao giờ vỡ giao diện).
import { useState } from "react";
import { getCoverImageUrl, getCoverInitial } from "@/lib/mockStories";

export function StoryCover({
  slug,
  title,
  coverColor,
  // Truyện do Admin thêm (bảng "stories" thật) có ảnh bìa do người dùng tự tải
  // lên (/uploads/stories/...), khác với đường dẫn /covers/<slug>.png của
  // truyện mẫu tĩnh — truyền coverUrl vào đây để ưu tiên dùng ảnh đó thay vì
  // suy ra từ slug.
  coverUrl,
  className,
  style,
  children,
}: {
  slug: string;
  title: string;
  coverColor: string;
  coverUrl?: string;
  className?: string;
  style?: React.CSSProperties;
  children?: React.ReactNode; // ví dụ badge "Nghe AI" chồng lên góc ảnh bìa
}) {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <div className={className} style={{ background: coverColor, ...style }}>
        {children}
        {getCoverInitial(title)}
      </div>
    );
  }

  return (
    <div className={className} style={{ padding: 0, overflow: "hidden", ...style }}>
      {children}
      <img
        src={coverUrl || getCoverImageUrl(slug)}
        alt={`Ảnh bìa truyện ${title}`}
        onError={() => setFailed(true)}
        style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }}
      />
    </div>
  );
}
