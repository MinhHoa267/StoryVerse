"use client";

import { useEffect, useRef, useState } from "react";

// Dùng cho tên truyện trong các thẻ (card) ở trang Danh sách truyện / Trang
// chủ / Thư viện: mặc định rút gọn về 1 dòng (hiện "…" nếu dài), để các thẻ
// cao bằng nhau; khi người dùng giữ chuột (hover) vào tên bị cắt, chữ sẽ tự
// chạy ngang qua lại để đọc được đầy đủ, rồi dừng lại khi rời chuột.
export default function MarqueeTitle({ text }: { text: string }) {
  const wrapRef = useRef<HTMLSpanElement>(null);
  const innerRef = useRef<HTMLSpanElement>(null);
  const [overflowPx, setOverflowPx] = useState(0);

  useEffect(() => {
    const measure = () => {
      const wrap = wrapRef.current;
      const inner = innerRef.current;
      if (!wrap || !inner) return;
      setOverflowPx(Math.max(0, inner.scrollWidth - wrap.clientWidth));
    };
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, [text]);

  const overflowing = overflowPx > 2;
  // Tốc độ chạy chữ tỉ lệ với độ dài phần bị cắt, để tên dài không bị trôi quá nhanh
  const duration = Math.max(2.5, overflowPx / 26);

  return (
    <span
      ref={wrapRef}
      className={`marquee-title${overflowing ? " marquee-title--overflow" : ""}`}
      style={
        overflowing
          ? ({ "--marquee-shift": `-${overflowPx}px`, "--marquee-duration": `${duration}s` } as React.CSSProperties)
          : undefined
      }
      title={overflowing ? text : undefined}
    >
      <span ref={innerRef} className="marquee-title__inner">
        {text}
      </span>
    </span>
  );
}
