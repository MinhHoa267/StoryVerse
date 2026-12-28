// Bộ khung nhẹ quanh gsap.ticker — dùng cho mọi hiệu ứng cần CHẠY LIÊN TỤC
// theo từng khung hình (vd: vòng quay đĩa than ở VinylPlayer) thay vì một
// animation CSS cố định, vì tốc độ quay (RPM) có thể đổi linh hoạt theo prop.
// "createFrameLoop" nhận 1 callback(deltaSeconds) được gọi mỗi khung hình khi
// loop đang "start()" — tự dừng hẳn khi "stop()" để không tốn CPU lúc không
// cần (vd: tạm dừng nhạc, ẩn tab, cuộn khỏi khung nhìn, bật giảm chuyển động).
import gsap from "gsap";

export interface FrameLoop {
  start(): void;
  stop(): void;
  readonly isRunning: boolean;
}

export function createFrameLoop(onTick: (deltaSeconds: number) => void): FrameLoop {
  let running = false;
  // gsap.ticker gọi callback với (time, deltaTime tính bằng mili-giây, frame)
  const tick = (_time: number, deltaTime: number) => {
    // deltaTime đôi khi rất lớn ở khung đầu tiên (tab vừa active lại) — giới
    // hạn lại để đĩa không bị "nhảy" một góc lớn bất thường.
    onTick(Math.min(deltaTime, 100) / 1000);
  };
  return {
    start() {
      if (running) return;
      running = true;
      gsap.ticker.add(tick);
    },
    stop() {
      if (!running) return;
      running = false;
      gsap.ticker.remove(tick);
    },
    get isRunning() {
      return running;
    },
  };
}
