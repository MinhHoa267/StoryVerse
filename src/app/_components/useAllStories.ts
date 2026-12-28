"use client";

// Gộp truyện mẫu tĩnh (STORY_LIST, trong mockStories.ts) với truyện THẬT do
// Admin thêm (bảng "stories" trong Postgres, GET /api/stories — public) để mọi
// trang hiển thị danh sách truyện (Trang chủ, Danh sách truyện, Thư viện...)
// đều thấy truyện mới thêm, không chỉ trang Admin.
import { useEffect, useState } from "react";
import { STORY_LIST, type Story } from "@/lib/mockStories";

export function useAllStories(): { stories: Story[]; loadingExtra: boolean } {
  const [extra, setExtra] = useState<Story[]>([]);
  const [loadingExtra, setLoadingExtra] = useState(true);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch("/api/stories");
        if (!res.ok || cancelled) return;
        const data: { items: Story[] } = await res.json();
        if (!cancelled) setExtra(data.items);
      } catch {
        // Best-effort: không có truyện thật nào cũng không sao, vẫn còn truyện mẫu
      } finally {
        if (!cancelled) setLoadingExtra(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  return { stories: [...extra, ...STORY_LIST], loadingExtra };
}
