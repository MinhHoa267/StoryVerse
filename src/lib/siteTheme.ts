// User-requested (mục 4): tông màu dark cho toàn trang, bật/tắt bằng nút ở
// navbar, lưu lựa chọn để lần sau mở lại vẫn giữ nguyên (giống cách reader
// page lưu theme đọc truyện — localStorage theo convention của dự án).
export const SITE_THEME_KEY = "storyverse_site_theme";

export type SiteTheme = "light" | "dark";

export function getSiteTheme(): SiteTheme {
  if (typeof window === "undefined") return "light";
  return window.localStorage.getItem(SITE_THEME_KEY) === "dark" ? "dark" : "light";
}

export function applySiteTheme(theme: SiteTheme) {
  if (typeof document === "undefined") return;
  if (theme === "dark") {
    document.documentElement.setAttribute("data-theme", "dark");
  } else {
    document.documentElement.removeAttribute("data-theme");
  }
}

export function setSiteTheme(theme: SiteTheme) {
  if (typeof window !== "undefined") {
    window.localStorage.setItem(SITE_THEME_KEY, theme);
  }
  applySiteTheme(theme);
}

// Script nhỏ chèn inline vào <head> để set data-theme TRƯỚC khi React
// hydrate/paint — tránh hiện tượng "nháy" sáng rồi mới chuyển tối (FOUC).
export const SITE_THEME_INIT_SCRIPT = `(function(){try{var t=localStorage.getItem(${JSON.stringify(
  SITE_THEME_KEY,
)});if(t==="dark"){document.documentElement.setAttribute("data-theme","dark");}}catch(e){}})();`;
