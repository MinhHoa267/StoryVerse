"use client";

// VinylPlayer — ảnh bìa truyện cách điệu thành vỏ đĩa than (sleeve), bên
// trong có 1 đĩa than thật sự trượt ra/xoay khi đang nghe. Thiết kế + mã
// nguồn 100% tự viết cho StoryVerse (không sao chép component trả phí nào),
// lấy cảm hứng từ ý tưởng "vinyl sleeve" người dùng mô tả: bìa truyện + đĩa
// than trượt lên khi hover/phát, kim hát hạ xuống kèm 1 tiếng "cạch" ngắn khi
// bắt đầu nghe, và tự dừng quay khi: tạm dừng, đổi sang tab khác, cuộn ra
// khỏi khung nhìn, hoặc người dùng bật "giảm chuyển động" (prefers-reduced-motion).
import { useEffect, useRef, useState } from "react";
import { createFrameLoop } from "@/lib/gsap";
import { StoryCover } from "./StoryCover";
import { getCoverInitial } from "@/lib/mockStories";

// Tiếng "kim hát chạm đĩa" ngắn — tự tổng hợp bằng Web Audio API (nhiễu trắng
// tắt dần rất nhanh qua bộ lọc cao tần), không cần file âm thanh nào cả.
function playNeedleDropSound() {
  try {
    const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctx) return;
    const ctx = new Ctx();
    const now = ctx.currentTime;
    const durationSec = 0.14;
    const bufferSize = Math.floor(ctx.sampleRate * durationSec);
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      const decay = Math.pow(1 - i / bufferSize, 3);
      data[i] = (Math.random() * 2 - 1) * decay;
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = "highpass";
    filter.frequency.value = 1400;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.1, now);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + durationSec);
    noise.connect(filter).connect(gain).connect(ctx.destination);
    noise.start(now);
    noise.stop(now + durationSec);
    noise.onended = () => ctx.close();
  } catch {
    // Trình duyệt không hỗ trợ / bị chặn autoplay audio context — bỏ qua,
    // không phải phần bắt buộc của trải nghiệm.
  }
}

export function VinylPlayer({
  slug,
  title,
  coverColor,
  coverUrl,
  isPlaying,
  onToggle,
  rpm = 33,
  lift = 24,
}: {
  slug: string;
  title: string;
  coverColor: string;
  coverUrl?: string;
  isPlaying: boolean;
  onToggle: () => void;
  // Tốc độ quay mâm đĩa than (24–78 vòng/phút, mặc định 33 như đĩa LP thật)
  rpm?: number;
  // Khoảng trượt lên (px) của đĩa than khi hover/đang phát
  lift?: number;
}) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const discRef = useRef<HTMLDivElement>(null);
  const angleRef = useRef(0);
  const loopRef = useRef(createFrameLoop(() => {}));
  const [hovered, setHovered] = useState(false);
  const [tabHidden, setTabHidden] = useState(false);
  const [inView, setInView] = useState(true);
  const [reducedMotion, setReducedMotion] = useState(false);

  // Tạo lại loop mỗi khi đổi rpm (tốc độ góc phụ thuộc rpm)
  useEffect(() => {
    const degPerSecond = (rpm / 60) * 360;
    const loop = createFrameLoop((dt) => {
      angleRef.current = (angleRef.current + degPerSecond * dt) % 360;
      if (discRef.current) discRef.current.style.transform = `rotate(${angleRef.current}deg)`;
    });
    loopRef.current = loop;
    return () => loop.stop();
  }, [rpm]);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReducedMotion(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);

  useEffect(() => {
    const onVisibility = () => setTabHidden(document.hidden);
    onVisibility();
    document.addEventListener("visibilitychange", onVisibility);
    return () => document.removeEventListener("visibilitychange", onVisibility);
  }, []);

  useEffect(() => {
    const el = wrapRef.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const obs = new IntersectionObserver(([entry]) => setInView(entry.isIntersecting), { threshold: 0.1 });
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  const spinning = isPlaying && !reducedMotion && !tabHidden && inView;

  useEffect(() => {
    if (spinning) loopRef.current.start();
    else loopRef.current.stop();
  }, [spinning]);

  const lifted = isPlaying || hovered;

  const handleToggle = () => {
    if (!isPlaying) playNeedleDropSound();
    onToggle();
  };

  return (
    <div
      ref={wrapRef}
      className="vinyl-player"
      style={{ "--vinyl-lift": `${lift}px` } as React.CSSProperties}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
    >
      <button
        type="button"
        className="vinyl-player__trigger"
        onClick={handleToggle}
        aria-label={isPlaying ? "Tạm dừng, cất đĩa than vào vỏ" : "Phát — kéo đĩa than ra nghe"}
        title={isPlaying ? "Tạm dừng" : "Nhấn để nghe"}
      >
        <StoryCover
          slug={slug}
          title={title}
          coverColor={coverColor}
          coverUrl={coverUrl}
          className="vinyl-player__sleeve"
        />
        <div className={`vinyl-player__disc-wrap${lifted ? " vinyl-player__disc-wrap--lifted" : ""}`}>
          <div ref={discRef} className="vinyl-player__disc">
            <div className="vinyl-player__grooves" />
            <div className="vinyl-player__label" style={{ background: coverColor }}>
              {getCoverInitial(title)}
            </div>
          </div>
        </div>
        <div className={`vinyl-player__tonearm${isPlaying ? " vinyl-player__tonearm--down" : ""}`} />
      </button>
    </div>
  );
}
