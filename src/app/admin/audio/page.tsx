"use client";

// Quản lý audio AI — giao diện tĩnh theo thiết kế Figma.
// Lưu ý: audio THẬT nằm ở service riêng (audio-service, bảng audio_chapters trên Postgres),
// trang này minh họa UI quản trị; khi cần dữ liệu thật phải thêm API đọc bảng audio_chapters.
import { useRequireAuth } from "@/lib/clientAuth";
import { AdminShell } from "../../_components/AdminShell";

const SAMPLE_AUDIO = [
  { story: "Thiên Hạ Đệ Nhất Kiếm", chapter: "Chương 1", voice: "Banmai", status: "success", label: "Ready", duration: "20:10" },
  { story: "Hoàng Hôn Nơi Phố Cổ", chapter: "Chương 2", voice: "Lê Minh", status: "danger", label: "Failed", duration: "21:11" },
  { story: "Mật Mã Tinh Vân", chapter: "Chương 3", voice: "Lan Nhi", status: "warning", label: "Processing", duration: "22:12" },
  { story: "Cô Nàng Đến Từ Tương Lai", chapter: "Chương 4", voice: "Gia Huy", status: "gray", label: "Lỗi thời", duration: "23:13" },
  { story: "Rồng Thức Giấc", chapter: "Chương 5", voice: "Banmai", status: "success", label: "Ready", duration: "24:14" },
  // Bổ sung thêm theo yêu cầu (mục 5) — dùng tên truyện thật và 4 giọng đọc
  // thật (Linh/Minh/Hà/Khoa) đang dùng ở trang Nghe truyện cho nhất quán.
  { story: "Khi Linh Khí Sống Lại: Nhật Ký Tu Tiên Ở Thời Hiện Đại", chapter: "Chương 1", voice: "Linh", status: "success", label: "Ready", duration: "18:32" },
  { story: "Khi Linh Khí Sống Lại: Nhật Ký Tu Tiên Ở Thời Hiện Đại", chapter: "Chương 2", voice: "Minh", status: "success", label: "Ready", duration: "19:05" },
  { story: "Tôi Làm BOSS Trong Thế Giới Game Kinh Dị", chapter: "Chương 1", voice: "Hà", status: "warning", label: "Processing", duration: "16:48" },
  { story: "Tôi Làm BOSS Trong Thế Giới Game Kinh Dị", chapter: "Chương 2", voice: "Khoa", status: "success", label: "Ready", duration: "17:21" },
  { story: "Cô Nàng Đến Từ Tương Lai", chapter: "Chương 1", voice: "Linh", status: "success", label: "Ready", duration: "15:59" },
  { story: "Cả Nhà Lén Nghe Tiếng Lòng, Cái Nhà Này Chưa Chết Tất Cả Đều Nhờ Tôi", chapter: "Chương 1", voice: "Hà", status: "success", label: "Ready", duration: "21:40" },
  { story: "Cả Nhà Lén Nghe Tiếng Lòng, Cái Nhà Này Chưa Chết Tất Cả Đều Nhờ Tôi", chapter: "Chương 2", voice: "Minh", status: "danger", label: "Failed", duration: "22:03" },
  { story: "Mắt Biếc", chapter: "Chương 1", voice: "Khoa", status: "gray", label: "Lỗi thời", duration: "14:27" },
];

export default function AdminAudioPage() {
  const { loading, user, logout, ready } = useRequireAuth(true);
  if (loading || !ready) return <div className="loading-screen">Đang tải…</div>;

  return (
    <AdminShell active="audio" title="Quản lý audio AI" user={user!} onLogout={logout}>
      <div className="table-toolbar">
        <div className="table-toolbar__filters">
          <input placeholder="🔍 Tìm theo truyện, chương…" style={{ minWidth: 220 }} />
          <select><option>Giọng đọc: Tất cả</option></select>
          <select><option>Trạng thái: Tất cả</option></select>
        </div>
        <button className="btn btn--primary">+ Tạo audio</button>
      </div>

      <div className="table-card">
        <table className="data-table">
          <thead><tr><th>Truyện</th><th>Chương</th><th>Giọng đọc</th><th>Trạng thái</th><th>Thời lượng</th><th>Thao tác</th></tr></thead>
          <tbody>
            {SAMPLE_AUDIO.map((a, i) => (
              <tr key={i}>
                <td>{a.story}</td>
                <td>{a.chapter}</td>
                <td>{a.voice}</td>
                <td><span className={`badge badge--${a.status}`}>{a.label}</span></td>
                <td>{a.duration}</td>
                <td>
                  <button className="link" style={{ background: "none", border: "none", cursor: "pointer", marginRight: 8 }}>Nghe</button>
                  <button className="link" style={{ background: "none", border: "none", cursor: "pointer", marginRight: 8 }}>Tạo lại</button>
                  <button className="link" style={{ background: "none", border: "none", cursor: "pointer", color: "var(--danger-text)" }}>Xóa</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </AdminShell>
  );
}
