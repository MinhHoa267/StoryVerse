"use client";

// Trang Cộng đồng — giao diện bảng tin + đăng bài, chưa có API /api/posts thật nên
// bài đăng mới chỉ lưu tạm trong state của trình duyệt (mất khi tải lại trang).
import { useState } from "react";
import { useYeuCauDangNhap } from "@/lib/clientAuth";
import { SiteNavbar } from "../_components/SiteNavbar";

interface BaiDang {
  id: string;
  ten: string;
  thoiGian: string;
  noiDung: string;
  thich: number;
  binhLuan: number;
}

const BANG_TIN_MAU: BaiDang[] = [
  { id: "1", ten: "Lan Anh", thoiGian: "2 giờ trước", noiDung: "Vừa đọc xong chương 120 của Thiên Hạ Đệ Nhất Kiếm, cái kết quá bất ngờ! Mọi người nghĩ nhân vật chính có thật sự phản bội không?", thich: 24, binhLuan: 8 },
  { id: "2", ten: "Quốc Bảo", thoiGian: "5 giờ trước", noiDung: "Giọng đọc AI nữ miền Bắc nghe rất truyền cảm, mình nghe truyện mỗi tối trước khi ngủ. Gợi ý cho mọi người nhé!", thich: 51, binhLuan: 15 },
  { id: "3", ten: "Hà My", thoiGian: "1 ngày trước", noiDung: "Ai có thể giới thiệu truyện ngôn tình học đường hay và nhẹ nhàng không ạ? Mình đang cần đọc giải trí cuối tuần.", thich: 12, binhLuan: 6 },
];

const BAI_CUA_TOI = [
  { ten: "Review Mật Mã Tinh Vân", trangThai: "Chờ duyệt", mau: "warning" as const },
  { ten: "Cảm nhận chương 120", trangThai: "Đã duyệt", mau: "success" as const },
  { ten: "Quảng cáo ngoài lề", trangThai: "Bị từ chối", mau: "danger" as const },
];

export default function TrangCongDong() {
  const { dangTai, nguoiDung, dangXuat, sanSang } = useYeuCauDangNhap();
  const [tab, setTab] = useState<"feed" | "cua-toi">("feed");
  const [noiDungMoi, setNoiDungMoi] = useState("");
  const [baiDang, setBaiDang] = useState(BANG_TIN_MAU);

  if (dangTai || !sanSang) return <div className="loading-screen">Đang tải…</div>;
  const chuCai = nguoiDung!.displayName.trim()[0]?.toUpperCase() ?? "?";

  const xuLyDangBai = () => {
    if (!noiDungMoi.trim()) return;
    setBaiDang((ds) => [
      { id: String(Date.now()), ten: nguoiDung!.displayName, thoiGian: "Vừa xong", noiDung: noiDungMoi, thich: 0, binhLuan: 0 },
      ...ds,
    ]);
    setNoiDungMoi("");
  };

  return (
    <div className="page">
      <SiteNavbar nguoiDung={nguoiDung!} active="cong-dong" onDangXuat={dangXuat} />
      <main className="container">
        <h1 className="section-title">Cộng đồng</h1>

        <div className="community-layout">
          <div>
            <div className="composer">
              <div className="composer__row">
                <div className="avatar">{chuCai}</div>
                <input
                  placeholder="Bạn đang nghĩ gì về truyện hôm nay?"
                  value={noiDungMoi}
                  onChange={(e) => setNoiDungMoi(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && xuLyDangBai()}
                />
              </div>
              <div className="composer__footer">
                <span>📎 Ảnh đính kèm · Bài sẽ chờ Admin duyệt</span>
                <button className="btn btn--primary btn--sm" onClick={xuLyDangBai}>
                  Đăng bài
                </button>
              </div>
            </div>

            <div className="chip-tabs">
              <button className={`chip-tab ${tab === "feed" ? "active" : ""}`} onClick={() => setTab("feed")}>
                Bảng tin
              </button>
              <button className={`chip-tab ${tab === "cua-toi" ? "active" : ""}`} onClick={() => setTab("cua-toi")}>
                Bài đăng của tôi
              </button>
            </div>

            {(tab === "feed" ? baiDang : baiDang.filter((b) => b.ten === nguoiDung!.displayName)).map((b) => (
              <div className="post-card" key={b.id}>
                <div className="post-card__head">
                  <div className="avatar">{b.ten[0]?.toUpperCase()}</div>
                  <div>
                    <strong>{b.ten}</strong>
                    <div>
                      <span>{b.thoiGian}</span>
                    </div>
                  </div>
                </div>
                <p className="post-card__body">{b.noiDung}</p>
                <div className="post-card__footer">
                  <span>♥ {b.thich} Thích</span>
                  <span>💬 {b.binhLuan} Bình luận</span>
                  <span>⚑ Báo cáo</span>
                </div>
              </div>
            ))}
          </div>

          <div>
            <div className="side-card">
              <h4>Bài đăng của tôi</h4>
              {BAI_CUA_TOI.map((b) => (
                <div className="my-post-row" key={b.ten}>
                  <span>{b.ten}</span>
                  <span className={`badge badge--${b.mau}`}>{b.trangThai}</span>
                </div>
              ))}
            </div>
            <div className="side-card">
              <h4>Quy tắc cộng đồng</h4>
              <ol>
                <li>Không spam, quảng cáo.</li>
                <li>Tôn trọng thành viên.</li>
                <li>Không nội dung nhạy cảm.</li>
                <li>Không tiết lộ nội dung (spoiler) không cảnh báo.</li>
              </ol>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
