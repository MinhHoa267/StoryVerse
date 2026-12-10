"use client";

// Quản lý chương — giao diện tĩnh theo thiết kế Figma (chưa có API /api/admin/chapters thật).
import { useYeuCauDangNhap } from "@/lib/clientAuth";
import { AdminShell } from "../../_components/AdminShell";

const CHUONG_MAU = [
  { so: 1, ten: "Khởi đầu của kiếm khách", congKhai: true, audio: "Sẵn sàng" },
  { so: 2, ten: "Ngôi làng bên sườn núi", congKhai: true, audio: "Sẵn sàng" },
  { so: 3, ten: "Thanh kiếm gỉ sét", congKhai: true, audio: "Sẵn sàng" },
  { so: 4, ten: "Cuộc gặp gỡ định mệnh", congKhai: true, audio: "Sẵn sàng" },
  { so: 5, ten: "Bí mật trong thư phòng", congKhai: true, audio: "Cần tạo lại" },
  { so: 6, ten: "Đêm trăng huyết", congKhai: true, audio: "Sẵn sàng" },
  { so: 7, ten: "Người lạ trên đường", congKhai: true, audio: "Sẵn sàng" },
  { so: 8, ten: "Hội nghị võ lâm", congKhai: true, audio: "Sẵn sàng" },
  { so: 9, ten: "Phản bội", congKhai: false, audio: "Cần tạo lại" },
  { so: 10, ten: "Đêm trước cuộc chiến", congKhai: false, audio: "Sẵn sàng" },
];

export default function TrangAdminChuong() {
  const { dangTai, nguoiDung, dangXuat, sanSang } = useYeuCauDangNhap(true);
  if (dangTai || !sanSang) return <div className="loading-screen">Đang tải…</div>;

  return (
    <AdminShell active="chuong" title="Quản lý chương" nguoiDung={nguoiDung!} onDangXuat={dangXuat}>
      <div className="table-toolbar">
        <div className="table-toolbar__filters">
          <input placeholder="🔍 Tìm chương…" style={{ minWidth: 220 }} />
          <select><option>Truyện: Thiên Hạ Đệ Nhất Kiếm</option></select>
        </div>
        <button className="btn btn--primary">+ Thêm chương</button>
      </div>

      <div className="table-card">
        <table className="data-table">
          <thead><tr><th>Số</th><th>Tiêu đề chương</th><th>Trạng thái</th><th>Audio</th><th>Cập nhật</th><th>Thao tác</th></tr></thead>
          <tbody>
            {CHUONG_MAU.map((c) => (
              <tr key={c.so}>
                <td>{c.so}</td>
                <td>{c.ten}</td>
                <td><span className={`badge ${c.congKhai ? "badge--success" : "badge--gray"}`}>{c.congKhai ? "Công khai" : "Ẩn"}</span></td>
                <td><span className={`badge ${c.audio === "Sẵn sàng" ? "badge--success" : "badge--warning"}`}>{c.audio}</span></td>
                <td>{c.so}/10/2026</td>
                <td>
                  <button className="link" style={{ background: "none", border: "none", cursor: "pointer", marginRight: 8 }}>Sửa</button>
                  <button className="link" style={{ background: "none", border: "none", cursor: "pointer" }}>Đổi thứ tự</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </AdminShell>
  );
}
