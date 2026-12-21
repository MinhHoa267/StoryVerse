// Trang trí cho panel bên trái của màn hình đăng nhập/đăng ký.
// Thay cho 2 vòng tròn mờ đơn điệu cũ: một minh họa cuốn sách mở + trang sách
// bay + các đốm sao lấp lánh, toàn bộ vẽ bằng SVG/CSS gốc (không dùng ảnh nào
// từ bên ngoài) và có vài hiệu ứng chuyển động nhẹ (trôi nổi + nhấp nháy) để
// phần đăng nhập đỡ "chết", thu hút mắt hơn mà vẫn nhẹ, không gây rối mắt.
export default function AuthShowcase() {
  return (
    <div className="auth-art" aria-hidden="true">
      {/* Cuốn sách mở, phát sáng, ở phía dưới panel */}
      <svg className="auth-art__book" viewBox="0 0 200 140" fill="none" xmlns="http://www.w3.org/2000/svg">
        <path
          d="M100 24 C 80 10, 40 6, 12 16 L12 112 C 40 102, 80 106, 100 120 C 120 106, 160 102, 188 112 L188 16 C 160 6, 120 10, 100 24 Z"
          fill="rgba(255,255,255,0.10)"
          stroke="rgba(255,255,255,0.55)"
          strokeWidth="2"
        />
        <path d="M100 24 L100 120" stroke="rgba(255,255,255,0.55)" strokeWidth="2" />
        <path d="M22 28 C 46 20, 76 22, 96 32" stroke="rgba(255,255,255,0.35)" strokeWidth="2" strokeLinecap="round" />
        <path d="M22 46 C 46 38, 76 40, 96 50" stroke="rgba(255,255,255,0.35)" strokeWidth="2" strokeLinecap="round" />
        <path d="M22 64 C 46 56, 70 58, 90 66" stroke="rgba(255,255,255,0.35)" strokeWidth="2" strokeLinecap="round" />
        <path d="M104 32 C 124 22, 154 20, 178 28" stroke="rgba(255,255,255,0.35)" strokeWidth="2" strokeLinecap="round" />
        <path d="M104 50 C 124 40, 154 38, 178 46" stroke="rgba(255,255,255,0.35)" strokeWidth="2" strokeLinecap="round" />
        <path d="M110 66 C 130 58, 154 56, 178 64" stroke="rgba(255,255,255,0.35)" strokeWidth="2" strokeLinecap="round" />
      </svg>

      {/* Vài trang sách nhỏ bay lượn ra khỏi cuốn sách.
          --rot truyền qua CSS custom property để animation (translateY) không
          vô tình ghi đè mất góc xoay tĩnh đặt trong class (transform ngắn gọn
          chỉ được phép xuất hiện một lần mỗi phần tử). */}
      <span className="auth-art__page auth-art__page--1" style={{ ["--rot" as string]: "-12deg" }} />
      <span className="auth-art__page auth-art__page--2" style={{ ["--rot" as string]: "8deg" }} />
      <span className="auth-art__page auth-art__page--3" style={{ ["--rot" as string]: "-4deg" }} />

      {/* Sao lấp lánh rải rác, nhấp nháy không đều để trông sống động */}
      {[0, 1, 2, 3, 4, 5].map((i) => (
        <span key={i} className={`auth-art__spark auth-art__spark--${i}`}>
          ✦
        </span>
      ))}
    </div>
  );
}
