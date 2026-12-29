// Dữ liệu truyện MẪU (giả lập) dùng chung cho các trang: Trang chủ, Danh sách truyện,
// Chi tiết truyện, Đọc truyện, Nghe truyện, Thư viện...
// Hiện DỰ ÁN CHƯA CÓ API /api/stories thật nên các trang này hiển thị dữ liệu tĩnh ở đây.
// Khi nào có API thật, chỉ cần thay chỗ import này bằng fetch("/api/stories").

// Danh sách thể loại cố định — dùng cho dropdown chọn thể loại ở form Admin
// "Thêm truyện"/"Sửa truyện" (gộp từ các thể loại đã xuất hiện trong truyện
// mẫu + vài thể loại phổ biến khác).
export const GENRE_OPTIONS = [
  "Huyền huyễn",
  "Ngôn tình",
  "Tu tiên",
  "Kiếm hiệp",
  "Viễn tưởng",
  "Trinh thám",
  "Kinh dị",
  "Học đường",
  "Đô thị",
  "Dã sử",
  "Xuyên không",
  "Hài hước",
  "Quân sự",
];

// Dùng chung (client + server) để đổi qua lại giữa số đếm thật và chuỗi hiển
// thị kiểu Việt Nam "12,4k" mockStories.ts đang dùng cho field "views". Đặt ở
// đây (không phải repositories/stories.ts) vì file đó import "../db" (chỉ
// chạy được ở server) — còn 2 hàm này cần dùng được cả ở client (vd sort
// "Phổ biến" ở trang Danh sách truyện).
export function parseViewCountString(s: string): number {
  const trimmed = s.trim().toLowerCase();
  const kMatch = trimmed.match(/^([\d.,]+)\s*k$/);
  if (kMatch) {
    const num = parseFloat(kMatch[1].replace(",", "."));
    return Number.isFinite(num) ? Math.round(num * 1000) : 0;
  }
  const digitsOnly = trimmed.replace(/[^\d]/g, "");
  return digitsOnly ? parseInt(digitsOnly, 10) : 0;
}

export function formatViewCount(n: number): string {
  if (n < 1000) return String(n);
  const thousands = Math.round((n / 1000) * 10) / 10;
  return `${thousands.toFixed(1).replace(".", ",")}k`;
}

export interface Story {
  slug: string;
  title: string;
  author: string;
  genres: string[];
  status: "Đang ra" | "Hoàn thành" | "Tạm ngưng";
  shortDescription: string;
  description: string;
  coverColor: string; // màu nền ảnh bìa giả lập
  // Chỉ có ở truyện do Admin thêm (bảng "stories" thật, xem src/controllers/storyController.ts):
  // ảnh bìa người dùng tự tải lên, đường dẫn /uploads/stories/... — ưu tiên hơn coverColor khi có.
  coverUrl?: string;
  rating: number;
  ratingCount: number;
  views: string;
  chapterCount: number;
  // Nội dung thật của chương đầu — dùng để demo gọi AI đọc thật (audio-service)
  firstChapterContent?: string;
  // Nội dung thật của NHIỀU chương — dùng để test chức năng Đọc truyện + Chuyển chương
  // (mỗi phần tử = 1 chương, theo đúng thứ tự; truyện nào không có thì trang /doc dùng văn bản mẫu chung)
  chapters?: { title: string; content: string }[];
}

export const STORY_LIST: Story[] = [
  {
    slug: "thien-ha-de-nhat-kiem",
    title: "Khi Linh Khí Sống Lại: Nhật Ký Tu Tiên Ở Thời Hiện Đại",
    author: "Tử Linh",
    genres: ["Huyền huyễn", "Ngôn tình", "Tu tiên"],
    status: "Hoàn thành",
    shortDescription: "Mạnh Thanh Ngô xuyên vào thân xác một nữ tu sĩ sinh viên, phải vừa giấu thân phận vừa thích nghi với một xã hội hiện đại nơi tu tiên là chuyện học đường bình thường.",
    description:
      "Mạnh Thanh Ngô, một đại tu sĩ từ ngàn năm trước, bất ngờ \"sống lại\" trong thân xác một nữ sinh viên Đại Học Tu Tiên Thủy Nguyệt ở một thế giới hiện đại kỳ lạ — nơi tu tiên được giáo dục miễn phí như đi học phổ thông, và mạng xã hội gọi là \"Thủy Kính\". Phải giấu kín thân phận thật, cô vừa dò xét xã hội mới vừa cố gắng không để lộ sơ hở giữa những người thân, bạn bè của thân xác mình. (Nguồn: gioitruyen.com, tác giả Tử Linh. Nội dung chương demo bên dưới vẫn là văn bản tự viết minh họa, không sao chép nguyên tác.)",
    coverColor: "#a5b4fc",
    rating: 4.8,
    ratingCount: 1200,
    views: "12,4k",
    chapterCount: 5,
    firstChapterContent:
      "Mạnh Thanh Ngô mở mắt, việc đầu tiên nàng nhận ra là trần nhà phía trên không phải mái đá động phủ quen thuộc, mà là một tấm la-phông sơn trắng với một vật hình tròn phát sáng dịu — thứ mà sau này nàng mới biết gọi là \"đèn LED\".",
    chapters: [
      {
        title: "Tỉnh dậy trong thân thể lạ",
        content:
          "Mạnh Thanh Ngô mở mắt, việc đầu tiên nàng nhận ra là trần nhà phía trên không phải mái đá động phủ quen thuộc, mà là một tấm la-phông sơn trắng với một vật hình tròn phát sáng dịu — thứ mà sau này nàng mới biết gọi là \"đèn LED\".\n\nCơ thể này trẻ hơn, linh lực bên trong lại mỏng manh đến mức đáng thương, như một ngọn nến sắp tắt so với biển linh khí cuồn cuộn nàng từng sở hữu. Ký ức rời rạc của thân chủ ùa về: đây là Lâm Tiểu Uyển, sinh viên năm hai của Đại Học Tu Tiên Thủy Nguyệt, vừa ngất xỉu giữa giờ học Dẫn Khí vì \"luyện tập quá sức\".\n\nThanh Ngô ngồi dậy, nhìn quanh căn phòng ký túc xá chật hẹp nhưng đầy những vật dụng kỳ lạ, lòng dấy lên một câu hỏi duy nhất: thời đại này, tu tiên đã trở thành... một môn học phổ thông sao?",
      },
      {
        title: "Bài kiểm tra linh lực đầu tiên",
        content:
          "Buổi chiều, Thanh Ngô bị gọi lên lớp Dẫn Khí để \"kiểm tra lại sau khi ngất\". Giảng viên, một người đàn ông trẻ đeo kính, đưa cho nàng một viên ngọc đo linh lực nhỏ bằng ngón tay cái, bảo nàng vận khí để nó đổi màu.\n\nChỉ cần một ý niệm thoáng qua, viên ngọc đã sáng rực lên như muốn nổ tung. Thanh Ngô giật mình thu tay lại, viên ngọc tối sầm trở về màu nguyên bản. Nàng vội diễn một màn loạng choạng, khiến ngọc chỉ le lói một chút ánh sáng yếu ớt.\n\n\"Lâm Tiểu Uyển, em lại dẫn khí kiểu nghiệp dư thế này thì thi lại chắc chắn trượt,\" giảng viên lắc đầu ghi chép. Thanh Ngô cúi đầu, giấu đi nụ cười khổ sở — hóa ra, muốn sống yên ổn ở nơi này, việc khó nhất không phải là tu luyện, mà là học cách... yếu đuối cho đúng mực.",
      },
      {
        title: "Người bạn cùng phòng đáng ngờ",
        content:
          "Về đến phòng, Thanh Ngô chạm mặt người bạn cùng phòng — một cô gái tên Đỗ Diệc Phi, ánh mắt sắc sảo khác thường so với một sinh viên bình thường. Diệc Phi nhìn nàng từ đầu đến chân rồi hỏi thẳng: \"Hôm nay cậu đi đứng khác lạ lắm, Tiểu Uyển. Có chuyện gì à?\"\n\nThanh Ngô khẽ sững người. Nàng biết cơ thể mới mang theo thói quen cũ — dáng đi thẳng lưng, ánh mắt điềm tĩnh của kẻ từng đứng đầu thiên hạ — rất khó che giấu hoàn toàn. Nàng vội nở một nụ cười gượng gạo, đáp rằng chỉ là mệt sau giờ kiểm tra.\n\nDiệc Phi không nói gì thêm, nhưng ánh mắt dò xét ấy vẫn còn vương lại rất lâu sau khi quay lưng. Thanh Ngô thầm nhắc nhở bản thân: ở thế giới này, sơ hở nhỏ nhất cũng có thể trở thành bí mật lớn nhất.",
      },
      {
        title: "Thủy Kính và những lời đồn",
        content:
          "Tối hôm đó, Thanh Ngô lần đầu mở ứng dụng \"Thủy Kính\" trên chiếc điện thoại của thân chủ — thứ mà ký ức mách bảo nàng là nơi cả trường cùng nhau bàn tán chuyện phiếm. Dòng trạng thái đầu tiên nàng thấy khiến tim nàng hẫng một nhịp: \"Có ai để ý Lâm Tiểu Uyển dạo này khác hẳn không? Hôm nay ngất giữa lớp mà tỉnh dậy lại điềm tĩnh như không có chuyện gì.\"\n\nBình luận bên dưới chia làm hai phe: một bên đoán nàng đang yêu, một bên nghi ngờ nàng bị \"tẩu hỏa nhập ma\" trong lúc luyện công. Không ai, kể cả Thanh Ngô, ngờ được sự thật còn ly kỳ hơn gấp bội.\n\nNàng tắt điện thoại, nhìn ra cửa sổ ký túc xá, nơi ánh đèn thành phố thay cho ánh sao nàng từng quen thuộc. \"Thủy Kính\" — nàng thầm nghĩ — hóa ra cũng không khác gì những lời đồn thổi chốn giang hồ ngày xưa, chỉ là nhanh hơn, và rộng hơn rất nhiều.",
      },
      {
        title: "Bí mật ngàn năm hé lộ",
        content:
          "Giữa đêm, một tin nhắn lạ gửi đến hộp thư riêng của nàng trên Thủy Kính, không ghi tên người gửi: \"Ta biết ngươi không phải Lâm Tiểu Uyển. Nếu muốn giữ bí mật này, ba ngày nữa, gặp ta ở tháp chuông sau giờ học.\"\n\nThanh Ngô nhìn dòng chữ hồi lâu, trong lòng dấy lên cảm giác quen thuộc đã lâu không có — cảm giác của một cao thủ đứng trước đối thủ xứng tầm. Nàng khẽ cười, gõ lại một dòng duy nhất: \"Được. Ta sẽ đến.\"\n\nCơn gió đêm lùa qua khung cửa sổ ký túc xá, mang theo một linh khí mơ hồ mà chỉ riêng nàng cảm nhận được — như thể cả thế giới hiện đại này, dưới lớp vỏ bình yên, vẫn còn ẩn giấu một dòng chảy tu tiên chưa từng tắt.",
      },
    ],
  },
  {
    slug: "hoang-hon-noi-pho-co",
    title: "Mắt Biếc",
    author: "Nguyễn Nhật Ánh",
    genres: ["Ngôn tình"],
    status: "Hoàn thành",
    shortDescription: "Ngạn yêu Hà Lan từ thuở thiếu thời đến khi trưởng thành, dẫu nàng chọn một người khác.",
    description:
      "Ngạn lớn lên ở làng Đo Đo, yêu Hà Lan bằng một tình yêu bền bỉ từ thuở còn thả diều trốn học đến khi cả hai rời làng lên phố. Nhưng Hà Lan dần bị cuốn vào thế giới phồn hoa và chọn một người đàn ông khác, để lại cho Ngạn một mối tình đơn phương day dứt suốt đời. (Nội dung demo bên dưới vẫn là văn bản tự viết minh họa, chưa trích từ nguyên tác.)",
    coverColor: "#fca5a5",
    rating: 4.7,
    ratingCount: 860,
    views: "9,1k",
    chapterCount: 5,
    firstChapterContent:
      "Một chuyện tình nhẹ nhàng bắt đầu từ một cuốn sách thiếu trang giữa hiệu sách cũ Hà Nội. Mưa tháng Giêng rơi lất phất trên con phố nhỏ, nơi cô đã tình cờ gặp anh lần đầu tiên.",
    chapters: [
      {
        title: "Hiệu sách cũ",
        content:
          "Phố cổ Hà Nội vào một chiều cuối thu, nắng nhạt dần sau những mái ngói rêu phong. An đẩy cánh cửa gỗ kẽo kẹt của hiệu sách cũ nằm khuất trong con ngõ nhỏ, nơi cô vẫn hay ghé mỗi cuối tuần để tìm những cuốn sách mà không nơi nào khác còn bán.\n\nMùi giấy cũ và bụi thời gian len lỏi trong không khí. Cô lướt ngón tay dọc theo các giá sách cao ngất, cho đến khi dừng lại trước một cuốn tiểu thuyết bìa da đã sờn màu. Khi mở ra, cô nhận thấy vài trang cuối đã bị xé mất, để lại câu chuyện dở dang một cách kỳ lạ.\n\n\"Cuốn đó thiếu trang từ khi tôi nhận về rồi,\" một giọng nói trầm ấm vang lên sau lưng. An quay lại, bắt gặp ánh mắt của một người đàn ông trẻ đang đứng giữa lối đi hẹp, tay cầm chồng sách cũ, nụ cười nhẹ nhàng như đã quen biết cô từ lâu.",
      },
      {
        title: "Trang giấy thiếu",
        content:
          "Người đàn ông ấy tên Khôi, chủ mới của hiệu sách sau khi ông chủ cũ qua đời. Anh kể rằng cuốn sách An đang cầm từng thuộc về một đôi tình nhân nào đó, và những trang bị xé có lẽ chứa đoạn kết của câu chuyện tình họ.\n\n\"Có khi nào,\" Khôi nói, mắt nhìn xa xăm ra khung cửa sổ nơi lá vàng đang rơi, \"người ta xé đi đoạn kết buồn để giữ lại phần đẹp nhất trong ký ức không?\" An bất giác mỉm cười trước câu nói có phần triết lý của một người xa lạ.\n\nHọ ngồi lại trò chuyện đến tận khi trời sập tối, về những cuốn sách, về Hà Nội, về những điều vụn vặt mà cả hai đều thấy thân quen đến lạ. Khi An rời hiệu sách, cô nhận ra mình đã quên mất lý do ban đầu khiến mình ghé vào đây.",
      },
      {
        title: "Cuộc hẹn bất ngờ",
        content:
          "Một tuần sau, An quay lại hiệu sách, viện cớ tìm mua thêm một cuốn khác, nhưng trong lòng cô biết rõ mình đang mong được gặp lại Khôi. Anh đã chờ sẵn, trên tay là một cuốn sổ nhỏ ghi chép những dòng anh tự viết tiếp cho đoạn kết bị thiếu của cuốn tiểu thuyết cũ.\n\n\"Tôi nghĩ mãi về câu chuyện đó,\" Khôi đưa cuốn sổ cho An, ngập ngừng nói, \"nên đã thử viết tiếp theo cách của riêng mình. Cô đọc thử xem có hợp lý không?\" An cầm lấy cuốn sổ, tim đập rộn ràng một cách khó hiểu.\n\nHọ hẹn nhau vào cuối tuần, đi dạo quanh hồ Gươm khi phố xá lên đèn. Dưới ánh hoàng hôn nhuộm vàng mặt nước, An chợt nhận ra nụ cười của Khôi đã trở thành điều cô mong chờ nhất mỗi khi nghĩ về những ngày cuối tuần sắp tới.",
      },
      {
        title: "Cơn mưa tháng Giêng",
        content:
          "Tháng Giêng đến, mang theo những cơn mưa phùn lất phất đặc trưng của miền Bắc. An và Khôi tình cờ gặp nhau trên con phố nhỏ gần hiệu sách, cả hai đều không mang ô, đành trú tạm dưới mái hiên một quán cà phê cũ.\n\n\"Em có nhớ cuốn sách thiếu trang không?\" Khôi hỏi, mắt nhìn những giọt mưa rơi xuống mái ngói. \"Anh đã viết xong phần kết rồi. Nhưng anh nghĩ, có lẽ đoạn kết thật sự nên để chính chúng ta viết tiếp, ngoài đời thật.\"\n\nAn quay sang nhìn anh, lòng xao động trước câu nói bất ngờ ấy. Mưa vẫn rơi, phố cổ vẫn trầm mặc như hàng trăm năm nay, nhưng trong khoảnh khắc đó, cả hai đều cảm nhận được điều gì đó đang chớm nở giữa họ, nhẹ nhàng như cơn mưa tháng Giêng.",
      },
      {
        title: "Lời thú nhận",
        content:
          "Mùa xuân về, hiệu sách cũ được Khôi trang trí thêm một góc nhỏ bày những chậu hoa đào. An đến thường xuyên hơn, đôi khi chỉ để ngồi đọc sách trong góc quen thuộc, lắng nghe tiếng Khôi sắp xếp lại những giá sách phía sau.\n\nMột buổi chiều, khi An chuẩn bị ra về, Khôi bất ngờ gọi giật lại. \"An này,\" anh nói, giọng có chút run rẩy hiếm thấy, \"anh muốn nói với em điều này từ lâu rồi. Từ ngày em mở cuốn sách thiếu trang đó, anh đã mong mỗi ngày đều có em ghé qua.\"\n\nAn đứng lặng giữa hiệu sách phảng phất mùi giấy cũ và hương hoa đào, cảm nhận trái tim mình đập rộn lên. Ngoài kia, hoàng hôn phố cổ đang buông xuống nhẹ nhàng, nhuộm vàng cả con ngõ nhỏ nơi câu chuyện của họ bắt đầu — và giờ đây, cũng là nơi một chương mới đang được viết tiếp.",
      },
    ],
  },
  {
    slug: "mat-ma-tinh-van",
    title: "Tam Thể",
    author: "Lưu Từ Hân",
    genres: ["Viễn tưởng"],
    status: "Hoàn thành",
    shortDescription: "Một dự án bí mật liên lạc được với nền văn minh ngoài hành tinh Tam Thể, mở ra cuộc khủng hoảng cho cả nhân loại.",
    description:
      "Từ một dự án quân sự bí mật thời Cách mạng Văn hóa, nhân loại vô tình liên lạc được với nền văn minh Tam Thể — một thế giới xa xôi đang chạy trốn khỏi hệ sao ba mặt trời bất ổn của chính họ. Khi hạm đội Tam Thể hướng về Trái Đất, con người phải đối mặt với một cuộc khủng hoảng sinh tồn vượt xa mọi tưởng tượng. (Nội dung demo bên dưới vẫn là văn bản tự viết minh họa, chưa trích từ nguyên tác.)",
    coverColor: "#86efac",
    rating: 4.4,
    ratingCount: 530,
    views: "7,0k",
    chapterCount: 5,
    firstChapterContent:
      "Một phi hành gia trẻ đối mặt với lựa chọn giữa nhiệm vụ và lời hứa trở về. Giữa những vì sao xa xôi, cô tự hỏi liệu mình có còn kịp giữ lời hứa với người ở lại Trái Đất.",
    chapters: [
      {
        title: "Chuyến bay cuối cùng",
        content:
          "Trạm vũ trụ Hằng Nga rung nhẹ khi tàu đẩy tách khỏi khoang chính, để lại phía sau quỹ đạo Trái Đất xanh thẳm đang thu nhỏ dần qua ô cửa kính. Phi hành gia Minh Thư siết chặt dây an toàn, ánh mắt không rời khỏi màn hình hiển thị hành trình sáu tháng tới trạm nghiên cứu Tinh Vân Rùa.\n\nĐây là nhiệm vụ cuối cùng trước khi cô có thể xin nghỉ hưu sớm, trở về với lời hứa đã trì hoãn quá lâu: về nhà, cưới người đàn ông đã chờ cô suốt năm năm qua những chuyến bay dài đằng đẵng.\n\n\"Chỉ sáu tháng nữa thôi,\" cô thì thầm với chính mình, mắt dán chặt vào bức ảnh nhỏ dán trên bảng điều khiển — gương mặt một người đàn ông đang cười, đứng trước căn nhà nhỏ ở ngoại ô. Con tàu tăng tốc, lao vào khoảng không đen thẳm, mang theo hy vọng và cả nỗi lo không tên.",
      },
      {
        title: "Tín hiệu lạ",
        content:
          "Ba tháng vào hành trình, hệ thống liên lạc bỗng bắt được một tín hiệu kỳ lạ phát ra từ vành đai tiểu hành tinh gần đó — một chuỗi mã nhị phân lặp đi lặp lại không khớp với bất kỳ tần số nào của Trạm Chỉ Huy Trái Đất.\n\nMinh Thư cùng kỹ sư trưởng Đức Anh dành nhiều giờ liền giải mã, cho đến khi họ nhận ra đó không phải nhiễu sóng ngẫu nhiên, mà là một thông điệp có cấu trúc — một dạng mật mã được thiết kế có chủ đích.\n\n\"Đây không phải do con người tạo ra,\" Đức Anh nói, giọng run lên vì phấn khích lẫn lo sợ. Minh Thư nhìn chằm chằm vào màn hình, cảm giác lạnh sống lưng lan khắp cơ thể. Nếu dự đoán của họ đúng, đây sẽ là phát hiện làm thay đổi lịch sử nhân loại — và cũng có thể là lý do khiến nhiệm vụ sáu tháng của cô kéo dài vô thời hạn.",
      },
      {
        title: "Trạm không gian bỏ hoang",
        content:
          "Theo dấu tín hiệu, con tàu đưa Minh Thư và đồng đội đến một trạm nghiên cứu bỏ hoang trôi nổi giữa vành đai tiểu hành tinh — trạm Tinh Vân Rùa, nơi một đoàn thám hiểm đã mất liên lạc hoàn toàn mười năm trước.\n\nBước qua cánh cửa khoang han gỉ, ánh đèn pin của họ lướt qua những hành lang tối om, phủ đầy bụi vũ trụ. Những cuốn nhật ký điện tử cuối cùng của đoàn thám hiểm trước vẫn còn lưu trong hệ thống, ghi lại những dòng chữ ngày càng hoảng loạn trước khi im bặt.\n\n\"Họ đã tìm thấy thứ gì đó,\" Minh Thư thì thầm, tay run run lướt qua dòng nhật ký cuối cùng: \"Mật mã không phải lời chào — đó là một lời cảnh báo.\" Cô và Đức Anh nhìn nhau, nhận ra chuyến đi này đã vượt xa khỏi phạm vi một nhiệm vụ nghiên cứu thông thường.",
      },
      {
        title: "Mật mã trong vì sao",
        content:
          "Sau nhiều ngày phân tích, nhóm của Minh Thư cuối cùng cũng giải mã trọn vẹn thông điệp: đó là tọa độ chỉ đến một hệ sao chưa từng được ghi nhận, kèm theo một chuỗi dữ liệu mô tả về một hiện tượng vũ trụ có khả năng ảnh hưởng đến quỹ đạo của chính Trái Đất trong vài thập kỷ tới.\n\nTrạm Chỉ Huy dưới mặt đất ngay lập tức yêu cầu kéo dài nhiệm vụ để xác minh thêm dữ liệu — đúng như nỗi lo mà Minh Thư từng cảm nhận. Cô đứng lặng trước màn hình, một bên là trách nhiệm với toàn nhân loại, một bên là lời hứa trở về đã khiến cô mong ngóng suốt nhiều tháng qua.\n\n\"Nếu không phải tôi tiếp tục,\" cô tự nhủ, \"ai sẽ là người giải mã nốt phần còn lại?\" Đêm đó, Minh Thư viết một bức thư dài gửi về Trái Đất, không chắc liệu người nhận có đọc được trước khi cô đưa ra quyết định cuối cùng.",
      },
      {
        title: "Lời hứa với Trái Đất",
        content:
          "Minh Thư đứng trước ô cửa kính lớn nhất của trạm Tinh Vân Rùa, nhìn Trái Đất chỉ còn là một chấm xanh mờ nhạt giữa biển sao mênh mông. Quyết định kéo dài nhiệm vụ đã được gửi đi, nhưng cô vẫn chưa đủ can đảm để báo tin ấy cho người đang chờ mình nơi quê nhà.\n\nTín hiệu phản hồi từ Trái Đất cuối cùng cũng đến, không phải lời trách móc như cô lo sợ, mà là một đoạn ghi âm ngắn: \"Anh biết việc em đang làm quan trọng đến thế nào. Anh sẽ đợi, dù là bao lâu đi nữa — miễn là em hứa sẽ trở về.\"\n\nNước mắt lăn dài trên má Minh Thư, lơ lửng thành những giọt nhỏ trong trạng thái không trọng lực. Cô mỉm cười, đặt tay lên tấm kính lạnh giá, thì thầm một lời hứa mới — không chỉ với người đang chờ đợi, mà còn với cả nhân loại đang dõi theo từ hành tinh xanh xa xôi ấy. \"Tôi sẽ giải mã trọn vẹn bí ẩn này. Và tôi sẽ trở về.\"",
      },
    ],
  },
  {
    slug: "co-nang-den-tu-tuong-lai",
    title: "Xuyên Nhanh: Bản Năng Tồn Sinh Của Bug",
    author: "Serena",
    genres: ["Huyền huyễn", "Ngôn tình"],
    status: "Hoàn thành",
    shortDescription: "Cô là một bug xuyên qua vô số thế giới để bảo vệ các nhân vật khí vận yếu thế, nhưng tuyệt đối không được để lộ thân phận bug của mình.",
    description:
      "Cô là một bug, nhưng tuyệt đối không thể để nó (hệ thống chủ) phát hiện mình là bug. Xuyên qua vô số thế giới, cô âm thầm bảo vệ những nhân vật khí vận yếu thế khỏi bị hãm hại, tiện thể trở thành kẻ chiến thắng nhân sinh ở mỗi thế giới mình ghé qua — trong khi nam chính khí vận nghịch thiên của mỗi thế giới cứ dần bị cuốn vào quỹ đạo của cô. (Nguồn: gioitruyen.com, tác giả Serena. Nội dung chương demo bên dưới vẫn là văn bản tự viết minh họa, không sao chép nguyên tác.)",
    coverColor: "#fde047",
    rating: 4.1,
    ratingCount: 410,
    views: "5,2k",
    chapterCount: 131,
    firstChapterContent:
      "Cô mở mắt giữa một đám cưới xa hoa, thân phận vừa \"tiếp quản\" là vị hôn thê bị bỏ rơi bên lề hôn lễ của người khác. Trong đầu vang lên giọng nói lạnh lùng quen thuộc của hệ thống: [Nhiệm vụ: Bảo vệ nam phụ khí vận yếu thế — Đường Tụng Dịch — vượt qua kiếp nạn hôn lễ.]",
    chapters: [
      {
        title: "Thế giới nhiệm vụ đầu tiên",
        content:
          "Cô mở mắt giữa một đám cưới xa hoa, thân phận vừa \"tiếp quản\" là vị hôn thê bị bỏ rơi bên lề hôn lễ của người khác. Trong đầu vang lên giọng nói lạnh lùng quen thuộc của hệ thống: [Nhiệm vụ: Bảo vệ nam phụ khí vận yếu thế — Đường Tụng Dịch — vượt qua kiếp nạn hôn lễ. Thời hạn: 7 ngày.]\n\nCô nhếch mép. Đây đã là thế giới nhiệm vụ thứ bốn mươi hai cô xuyên qua, và chưa một lần hệ thống phát hiện ra điều cô giấu kỹ nhất: cô không phải một \"người chơi\" bình thường, mà là một con bug lọt vào chính hệ thống này, sống sờ sờ giữa vô số thế giới mà đáng lẽ chỉ tồn tại trong dữ liệu.\n\n\"Bắt đầu thôi,\" cô thì thầm, bước về phía người đàn ông đang đứng lẻ loi giữa đám đông chế giễu, nụ cười trên môi cô pha lẫn giữa toan tính và một chút gì đó không nên có — sự quan tâm thật lòng.",
      },
      {
        title: "Minh oan giữa hôn lễ",
        content:
          "Đường Tụng Dịch, theo đúng khí vận \"nghịch thiên\" của một nam phụ bị thế giới ngược đãi, đang bị chính vị hôn thê thật — con gái nhà quyền quý — vu oan trộm cắp ngay giữa hôn lễ. Đám đông vây quanh, những lời mắng nhiếc như dao cứa.\n\nCô bước ra, không cần dùng đến chiêu trò hoa mỹ, chỉ lặng lẽ đặt một vật chứng nhỏ cô \"tình cờ nhặt được\" vào tay quản gia — bằng chứng duy nhất đủ sức lật ngược toàn bộ câu chuyện. Đám đông xôn xao, ánh mắt bắt đầu dao động.\n\nTụng Dịch nhìn cô, ánh mắt từ nghi hoặc chuyển dần sang điều gì đó sâu hơn. Hắn không biết, và tuyệt đối không được biết, rằng người phụ nữ vừa cứu mình khỏi vực thẳm danh dự, thực chất chính là một kẽ hở không nên tồn tại giữa guồng máy vận mệnh của thế giới này.",
      },
      {
        title: "Lỗi hệ thống",
        content:
          "Nhiệm vụ hoàn thành sớm hơn dự kiến, nhưng cô lại nán lại thêm một ngày — điều chưa từng xảy ra ở bốn mươi mốt thế giới trước đó. Hệ thống trong đầu cô phát ra một tiếng \"tít\" khẽ, như đang... phân vân.\n\n[Cảnh báo: phát hiện độ lệch hành vi bất thường. Đang quét lại dữ liệu ký chủ.] Cô giật mình, vội vàng thu liễm lại toàn bộ cảm xúc, ép bản thân trở về trạng thái \"hoàn thành nhiệm vụ, chuẩn bị xuyên thế giới tiếp theo\" tiêu chuẩn.\n\nNhưng trước khi ánh sáng xuyên không bao trùm lấy cô, Tụng Dịch bất ngờ nắm lấy cổ tay cô, ánh mắt kiên định: \"Dù ở thế giới nào, lần sau gặp lại... ta nhất định sẽ nhận ra nàng.\" Cô sững người — có lẽ, đây mới chính là lỗi hệ thống lớn nhất mà cô từng để lộ ra.",
      },
    ],
  },
  {
    slug: "rong-thuc-giac",
    title: "Sherlock Holmes Toàn Tập",
    author: "Arthur Conan Doyle",
    genres: ["Trinh thám"],
    status: "Hoàn thành",
    shortDescription: "Thám tử lừng danh Sherlock Holmes cùng bác sĩ Watson phá những vụ án hóc búa nhất London.",
    description: "Bằng khả năng suy luận phi thường, thám tử Sherlock Holmes cùng người bạn đồng hành Dr. Watson lần lượt phá giải những vụ án tưởng chừng bế tắc nhất ở London cuối thế kỷ 19, từ các vụ trộm, mưu sát cho đến âm mưu trả thù kéo dài nhiều năm. (Nội dung demo bên dưới vẫn là văn bản tự viết minh họa, chưa trích từ nguyên tác.)",
    coverColor: "#93c5fd",
    rating: 4.8,
    ratingCount: 2100,
    views: "18,9k",
    chapterCount: 168,
  },
  {
    slug: "bi-mat-can-gac-mai",
    title: "Cho Tôi Xin Một Vé Đi Tuổi Thơ",
    author: "Nguyễn Nhật Ánh",
    genres: ["Học đường"],
    status: "Hoàn thành",
    shortDescription: "Những hồi ức dung dị mà tinh nghịch về tuổi thơ của một nhóm bạn nhỏ ở một thị trấn Việt Nam.",
    description:
      "Nhân vật \"tôi\" nhìn lại tuổi thơ của mình cùng nhóm bạn Hải cò, Tủn, Tí sún... với những trò nghịch ngợm hồn nhiên: đặt tên lại cho thế giới, \"xử án\" công bằng trong xóm, hay những rung động đầu đời ngây ngô. Một cuốn sách về nỗi khát khao được trở lại tuổi thơ trong trẻo, dù chỉ một lần. (Nội dung demo bên dưới vẫn là văn bản tự viết minh họa, chưa trích từ nguyên tác.)",
    coverColor: "#f9a8d4",
    rating: 4.3,
    ratingCount: 280,
    views: "3,4k",
    chapterCount: 25,
    firstChapterContent:
      "Cô gái trẻ phát hiện một cuốn nhật ký bí ẩn để lại từ 30 năm trước, giấu kỹ trên căn gác mái phủ đầy bụi của ngôi nhà cũ mà bà nội để lại.",
  },
  {
    slug: "nhat-ky-hoc-duong",
    title: "Tôi Làm BOSS Trong Thế Giới Game Kinh Dị",
    author: "Tử Linh",
    genres: ["Kinh dị", "Huyền huyễn"],
    status: "Đang ra",
    shortDescription: "Bối Song xuyên không đến tương lai, trở thành một BOSS nhỏ trong game kinh dị của thế giới tinh tế, phải tự xây dựng phó bản để sinh tồn.",
    description:
      "Sau khi tận thế ập đến, Bối Song sống sót nhờ dị năng triệu hồi linh thể, nhưng bất ngờ xuyên không đến một tương lai xa xôi và trở thành một NPC BOSS cấp thấp trong tựa game kinh dị của \"Thế Giới Điên Đảo\" — nơi công nghệ có thể chiết xuất cảm xúc con người thành năng lượng. Để không bị xóa bỏ vì điểm BOSS quá thấp, cô phải nhanh chóng xây dựng phó bản, thiết lập cốt truyện và học cách trở thành một BOSS kinh dị \"đạt chuẩn\". (Nguồn: gioitruyen.com, tác giả Tử Linh. Nội dung chương demo bên dưới vẫn là văn bản tự viết minh họa, không sao chép nguyên tác.)",
    coverColor: "#5eead4",
    rating: 4.0,
    ratingCount: 190,
    views: "2,1k",
    chapterCount: 62,
    firstChapterContent:
      "Bối Song mở mắt trong một căn phòng tối om, mùi ẩm mốc và tiếng nhạc nền rợn người vang vọng đâu đó. Một giao diện trong suốt hiện ra trước mắt: [BOSS cấp 3 — Hồn Ma Lầu 7. Điểm uy hiếp hiện tại: 12/100.]",
    chapters: [
      {
        title: "Tỉnh dậy trong vai phản diện",
        content:
          "Bối Song mở mắt trong một căn phòng tối om, mùi ẩm mốc và tiếng nhạc nền rợn người vang vọng đâu đó. Một giao diện trong suốt hiện ra trước mắt: [BOSS cấp 3 — Hồn Ma Lầu 7. Điểm uy hiếp hiện tại: 12/100. Cảnh báo: điểm uy hiếp dưới 50 sau 72 giờ sẽ bị xóa bỏ khỏi hệ thống.]\n\nCô còn chưa kịp hoàn hồn vì cơn tận thế ở quê nhà, giờ đây lại bị ném thẳng vào một tương lai xa lạ, khoác lên mình thân phận một \"quái vật\" trong trò chơi kinh dị có tên \"Thế Giới Điên Đảo\" — nơi nỗi sợ hãi của người chơi được công nghệ chiết xuất thành năng lượng nuôi sống cả thành phố.\n\nBối Song nhìn xuống đôi tay giờ đã nhuốm màu xanh nhợt nhạt của một hồn ma, bật cười chua chát. \"Được thôi,\" cô lẩm bẩm, \"không có nghĩa là làm BOSS thì không có đường sống.\"",
      },
      {
        title: "Xây dựng phó bản đầu tiên",
        content:
          "Để không bị xóa bỏ, Bối Song phải tự thiết kế lại \"phó bản\" của mình — ngôi nhà cũ nát mà cô đang trú ngụ — sao cho đủ sức dọa người chơi mà vẫn giữ được logic hợp lý theo quy tắc của hệ thống game.\n\nCô tận dụng dị năng triệu hồi linh thể còn sót lại từ thời tận thế, gọi ra vài \"trợ thủ\" vô hình để sắp đặt bẫy, âm thanh và ánh sáng chớp tắt đúng nhịp. Tấm bảng điểm uy hiếp trước mắt nhích dần lên 12 rồi 15, chậm nhưng chắc.\n\nGiữa lúc đang bận rộn, một dòng cảnh báo mới hiện lên: [Phát hiện một nhóm người chơi đang tiến vào Lầu 7. Thời gian còn lại: 10 phút.] Bối Song hít một hơi thật sâu — buổi \"biểu diễn\" đầu tiên trong vai phản diện của cô sắp bắt đầu.",
      },
      {
        title: "Người chơi đầu tiên bước vào",
        content:
          "Nhóm người chơi bước vào là bốn sinh viên trẻ, tay cầm đèn pin run rẩy nhưng miệng vẫn cười đùa để trấn an nhau. Bối Song nấp sau cánh cửa gỗ mục, lặng lẽ quan sát, cảm nhận rõ từng nhịp tim hoảng loạn của họ qua lớp cảm biến mà hệ thống cấp cho một BOSS.\n\nCô chọn thời điểm hoàn hảo — ngay khi cả nhóm tách ra tìm manh mối — để một trong các linh thể của mình tạo ra tiếng bước chân nặng nề phía sau lưng cô gái đi lẻ. Tiếng hét thất thanh vang lên, kéo theo điểm uy hiếp nhảy vọt thêm tám điểm.\n\nNhìn con số 23 hiện trên bảng điều khiển, Bối Song lần đầu tiên từ khi \"sống lại\" trong vai BOSS cảm thấy một tia hy vọng mong manh. Có lẽ, con đường sinh tồn trong thế giới điên đảo này, không hẳn là không có lối ra.",
      },
    ],
  },
  {
    slug: "vuong-quoc-suong-mu",
    title: "Thiên Long Bát Bộ",
    author: "Kim Dung",
    genres: ["Kiếm hiệp"],
    status: "Hoàn thành",
    shortDescription: "Số phận ba nhân vật Kiều Phong, Đoàn Dự, Hư Trúc đan xen giữa võ lâm thời Bắc Tống.",
    description: "Giữa thời loạn lạc Bắc Tống, ba con người với xuất thân khác biệt — Kiều Phong, bang chủ Cái Bang mang thân thế bí ẩn; Đoàn Dự, hoàng tử nước Đại Lý si tình; và Hư Trúc, tiểu hòa thượng ngây thơ bỗng dưng gặp kỳ duyên — cùng bị cuốn vào những ân oán giang hồ và bi kịch dân tộc. (Nội dung demo bên dưới vẫn là văn bản tự viết minh họa, chưa trích từ nguyên tác.)",
    coverColor: "#fdba74",
    rating: 4.8,
    ratingCount: 970,
    views: "11,0k",
    chapterCount: 99,
  },
  {
    slug: "tinh-yeu-o-tang-13",
    title: "Tam Sinh Tam Thế Thập Lý Đào Hoa",
    author: "Đường Thất Công Tử",
    genres: ["Ngôn tình"],
    status: "Hoàn thành",
    shortDescription: "Mối tình xuyên ba kiếp giữa nữ thần hồ ly Bạch Thiển và thái tử Dạ Hoa giữa chốn tiên giới.",
    description: "Trải qua ba kiếp sống, ba lần mang danh tính khác nhau, nữ thần hồ ly Bạch Thiển và thái tử thiên giới Dạ Hoa hết lần này đến lần khác gặp gỡ, yêu thương, quên lãng rồi tìm lại nhau giữa những biến cố của tiên giới và nhân gian. (Nội dung demo bên dưới vẫn là văn bản tự viết minh họa, chưa trích từ nguyên tác.)",
    coverColor: "#d8b4fe",
    rating: 4.6,
    ratingCount: 640,
    views: "6,7k",
    chapterCount: 136,
  },
  {
    slug: "ho-so-tham-tu-meo",
    title: "Thám Tử Lừng Danh Conan",
    author: "Aoyama Gosho",
    genres: ["Học đường", "Trinh thám"],
    status: "Đang ra",
    shortDescription: "Nam sinh thám tử Shinichi bị biến thành đứa trẻ, bí mật phá án dưới thân phận Conan Edogawa.",
    description: "Sau khi bị một tổ chức bí ẩn ép uống thuốc độc khiến cơ thể trở về hình hài một đứa trẻ, nam sinh thám tử tài ba Kudo Shinichi phải giấu thân phận thật, lấy tên Conan Edogawa, sống cùng cô bạn thanh mai trúc mã và bí mật hỗ trợ phá án trong lúc truy tìm manh mối về tổ chức áo đen đã hại mình. (Nội dung demo bên dưới vẫn là văn bản tự viết minh họa, chưa trích từ nguyên tác.)",
    coverColor: "#99f6e4",
    rating: 4.4,
    ratingCount: 300,
    views: "4,0k",
    chapterCount: 104,
  },
  {
    // Truyện thứ 11 — truyện thật thứ 4 lấy từ gioitruyen.com, do người dùng
    // tự tìm và cung cấp tên/ảnh bìa thật (xem hội thoại dự án).
    slug: "ca-nha-nghe-len-tieng-long",
    title: "Cả Nhà Lén Nghe Tiếng Lòng, Cái Nhà Này Chưa Chết Tất Cả Đều Nhờ Tôi",
    author: "Vân Cửu Cửu",
    genres: ["Ngôn tình", "Huyền huyễn", "Đô thị"],
    status: "Đang ra",
    shortDescription: "Một món đồ sứ thanh hoa nghìn năm thành tinh, bị bế nhầm vào một nhà giàu, có khả năng nghe được tiếng lòng của những người xung quanh.",
    description:
      "Nguyên Khinh Khinh vốn là một món đồ sứ thanh hoa nghìn năm tu luyện thành tinh, sau khi tỉnh dậy lại phát hiện mình trở thành \"con gái thất lạc\" bị bế nhầm của một gia đình giàu có. Với khả năng đặc biệt là nghe được tiếng lòng người khác, cô dần vạch trần những toan tính giả tạo xung quanh mình — kể cả của vị \"anh rể tương lai\" hóa ra là một con cương thi ngàn năm. (Nguồn: gioitruyen.com, tác giả Vân Cửu Cửu. Nội dung chương demo bên dưới vẫn là văn bản tự viết minh họa, không sao chép nguyên tác.)",
    coverColor: "#93c5fd",
    rating: 4.6,
    ratingCount: 175,
    views: "1,8k",
    chapterCount: 4,
    firstChapterContent:
      "Nguyên Khinh Khinh từng là một món đồ sứ thanh hoa trải qua nghìn năm hấp thụ linh khí mà thành tinh, vậy mà khi mở mắt, nàng lại thấy mình nằm giữa một phòng bệnh viện sang trọng, xung quanh là những gương mặt xa lạ đang khóc trong vui mừng: \"Tìm được rồi! Con gái thất lạc của nhà họ Chử cuối cùng cũng tìm được rồi!\"",
    chapters: [
      {
        title: "Tỉnh dậy trong thân phận con gái thất lạc",
        content:
          "Nguyên Khinh Khinh từng là một món đồ sứ thanh hoa trải qua nghìn năm hấp thụ linh khí mà thành tinh, vậy mà khi mở mắt, nàng lại thấy mình nằm giữa một phòng bệnh viện sang trọng, xung quanh là những gương mặt xa lạ đang khóc trong vui mừng: \"Tìm được rồi! Con gái thất lạc của nhà họ Chử cuối cùng cũng tìm được rồi!\"\n\nKý ức chắp vá cho nàng biết: mười tám năm trước, hai đứa trẻ sơ sinh bị bệnh viện bế nhầm, một tiểu thư nhà giàu lớn lên trong gia đình nghèo, còn thân xác nàng đang mượn — vốn thuộc về đứa trẻ nhà nghèo — nay được đón về đúng vị trí \"tiểu thư đích thực\" của gia tộc họ Chử.\n\nNàng chưa kịp xử lý hết mọi chuyện thì một khả năng kỳ lạ chợt trỗi dậy trong đầu — nàng có thể nghe thấy tiếng lòng của mọi người xung quanh, rõ như nghe chuông gió. Và tiếng lòng đầu tiên nàng \"nghe lén\" được, lại là của chính người mẹ đang ôm nàng khóc nức nở: \"Xin lỗi con, mẹ phải đóng kịch thế này, vì gia tộc...\"",
      },
      {
        title: "Bữa cơm đoàn tụ",
        content:
          "Giữa bữa cơm đoàn tụ đầu tiên, cả nhà họ Chử thay nhau bày tỏ yêu thương nàng bằng lời nói ngọt ngào, nhưng tiếng lòng mà Khinh Khinh nghe được lại hoàn toàn khác: người chị cả thầm tính kế gạt nàng ra khỏi quyền thừa kế, người chú thầm oán trách sự trở về của nàng sẽ chia bớt gia sản.\n\nKhinh Khinh vẫn mỉm cười ăn uống bình thản, trong lòng thầm đánh giá lại toàn bộ bàn cờ mà nàng vừa bị đẩy vào. Là một món đồ sứ từng chứng kiến bao đời chủ nhân tranh đoạt, trò giả tạo của người phàm này, với nàng, chẳng khác nào trò trẻ con.\n\nChỉ có một tiếng lòng khiến nàng khựng lại vài giây — của vị \"anh rể tương lai\" sắp cưới chị hai nàng, ngồi cuối bàn, trầm mặc lạ thường. Tiếng lòng hắn không giống người thường chút nào: lạnh lẽo, trống rỗng, như vọng ra từ một nơi đã ngừng đập suốt nghìn năm.",
      },
      {
        title: "Tiếng lòng ngàn năm",
        content:
          "Khinh Khinh âm thầm dò xét người đàn ông ấy — Mục Hạc Hiên, vị hôn phu tương lai được cả nhà họ Chử ca ngợi là hoàn mỹ không tì vết. Càng quan sát, nàng càng nhận ra những điều bất thường: hắn không đổ bóng dưới ánh đèn quá gắt, và tay hắn luôn lạnh đến mức ngay cả tách trà nóng cũng không thể làm ấm lên.\n\nMột đêm, nàng vô tình \"nghe lén\" được tiếng lòng thật sự của hắn, không phải vọng ra từ suy nghĩ, mà từ một nơi sâu hơn — như một lời nguyền đã ngủ yên ngàn năm: \"Một ngàn năm rồi... cuối cùng cũng có người nghe thấy ta.\"\n\nKhinh Khinh đứng sững giữa hành lang tối, lần đầu tiên trong kiếp làm đồ sứ thành tinh của mình, nàng cảm nhận được một linh hồn còn cô độc hơn cả nàng. Và nàng biết, bí mật của gia tộc họ Chử chắc chắn không chỉ dừng lại ở một vụ bế nhầm con.",
      },
      {
        title: "Lời cảnh cáo ngầm",
        content:
          "Sáng hôm sau, Khinh Khinh quyết định dò hỏi quản gia già nhất trong phủ về gốc gác của Mục Hạc Hiên. Bà lão tái mặt, kéo nàng vào một góc khuất, giọng run run: \"Thiếu gia à, đừng hỏi nhiều về người đó. Hai mươi năm trước, phu nhân cả nhà ta...\"\n\nCâu chuyện bị cắt ngang bởi tiếng bước chân quen thuộc. Mục Hạc Hiên xuất hiện ở đầu hành lang, ánh mắt nhìn thẳng vào Khinh Khinh như đã biết rõ mọi chuyện nàng vừa nghe được. Hắn khẽ nhếch môi, nụ cười vừa dịu dàng vừa chứa đựng một lời cảnh cáo ngầm.\n\n\"Tiểu thư tò mò về ta sao?\" hắn hỏi, giọng trầm thấp. \"Vậy thì, đổi lại, ta cũng rất muốn biết... vì sao một món đồ sứ lại biết nghe tiếng lòng người khác.\"",
      },
    ],
  },
];

export function findBySlug(slug: string): Story | undefined {
  return STORY_LIST.find((t) => t.slug === slug);
}

// Chữ cái hiển thị khi KHÔNG tải được ảnh bìa (dự phòng cho <StoryCover>)
export function getCoverInitial(title: string): string {
  return title.trim()[0]?.toUpperCase() ?? "?";
}

// Ảnh bìa (poster) thật của truyện — tạo sẵn dưới public/covers/<slug>.png
// (xem scripts/gen_covers.py). Khi dự án có module upload ảnh bìa thật từ
// Admin, chỉ cần thay hàm này bằng field ảnh lấy từ CSDL.
export function getCoverImageUrl(slug: string): string {
  return `/covers/${slug}.png`;
}
