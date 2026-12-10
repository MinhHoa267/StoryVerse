"use client";

// Quản lý audio AI — giao diện tĩnh theo thiết kế Figma.
// Lưu ý: audio THẬT nằm ở service riêng (audio-service, bảng audio_chapters trên Postgres),
// trang này minh họa UI quản trị; khi cần dữ liệu thật phải thêm API đọc bảng audio_chapters.
import { useYeuCauDangNhap } from "@/lib/clientAuth";
import { AdminShell } from "../../_components/AdminShell";

const AUDIO_MAU = [
  { truyen: "Thiên Hạ Đệ Nhất Kiếm", chuong: "Chương 1", giong: "Banmai", trang: "success", nhan: "Ready", thoiLuong: "20:10" },
  { truyen: "Hoàng Hôn Nơi Phố Cổ", chuong: "Chương 2", giong: "Lê Minh", trang: "danger", nhan: "Failed", thoiLuong: "21:11" },
  { truyen: "Mật Mã Tinh Vân", chuong: "Chương 3", giong: "Lan Nhi", trang: "warning", nhan: "Processing", thoiLuong: "22:12" },
  { truyen: "Cô Nàng Đến Từ Tương Lai", chuong: "Chương 4", giong: "Gia Huy", trang: "gray", nhan: "Lỗi thời", thoiLuong: "23:13" },
  { truyen: "Rồng Thức Giấc", chuong: "Chương 5", giong: "Banmai", trang: "success", nhan: "Ready", thoiLuong: "24:14" },
];

export default function TrangAdminAudio() {
  const { dangTai, nguoiDung, dangXuat, sanSang } = useYeuCauDangNhap(true);
  if (dangTai || !sanSang) return <div className="loading-screen">Đang tải…</div>;

  return (
    <AdminShell active="audio" title="Quản lý audio AI" nguoiDung={nguoiDung!} onDangXuat={dangXuat}>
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
            {AUDIO_MAU.map((a, i) => (
              <tr key={i}>
                <td>{a.truyen}</td>
                <td>{a.chuong}</td>
                <td>{a.giong}</td>
                <td><span className={`badge badge--${a.trang}`}>{a.nhan}</span></td>
                <td>{a.thoiLuong}</td>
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
