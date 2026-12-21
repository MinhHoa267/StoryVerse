// Dữ liệu truyện MẪU (giả lập) dùng chung cho các trang: Trang chủ, Danh sách truyện,
// Chi tiết truyện, Đọc truyện, Nghe truyện, Thư viện...
// Hiện DỰ ÁN CHƯA CÓ API /api/stories thật nên các trang này hiển thị dữ liệu tĩnh ở đây.
// Khi nào có API thật, chỉ cần thay chỗ import này bằng fetch("/api/stories").

export interface Story {
  slug: string;
  title: string;
  author: string;
  genres: string[];
  status: "Đang ra" | "Hoàn thành" | "Tạm ngưng";
  shortDescription: string;
  description: string;
  coverColor: string; // màu nền ảnh bìa giả lập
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
      "Gió đêm thổi qua những mái ngói rêu phong, mang theo hơi lạnh của mùa đông sắp tới. Lý Phong đứng lặng bên cửa sổ, ánh mắt xa xăm nhìn về phía thành cổ nơi ánh đèn lập lòe như những vì sao rơi xuống trần gian. Ngày mai, mọi thứ sẽ thay đổi mãi mãi.",
    chapters: [
      {
        title: "Khởi đầu của kiếm khách",
        content:
          "Gió đêm thổi qua những mái ngói rêu phong, mang theo hơi lạnh của mùa đông sắp tới. Lý Phong đứng lặng bên cửa sổ, ánh mắt xa xăm nhìn về phía thành cổ nơi ánh đèn lập lòe như những vì sao rơi xuống trần gian. Ngày mai, mọi thứ sẽ thay đổi mãi mãi.\n\nHắn còn nhớ rõ lời sư phụ dặn trước lúc lâm chung: \"Con đường giang hồ không dành cho kẻ yếu lòng. Thanh kiếm gỉ sét kia, một ngày nào đó sẽ tự chọn chủ nhân xứng đáng.\" Khi ấy Lý Phong còn chưa hiểu hết ý nghĩa, chỉ biết gật đầu, nước mắt lăn dài trên gò má gầy guộc.\n\nMười năm sau, hắn rời khỏi ngôi miếu hoang nơi mình lớn lên, mang theo thanh kiếm cũ kỹ và một bọc hành lý nhỏ. Con đường xuống núi quanh co, sương mù giăng kín lối đi, nhưng trong lòng hắn không hề có chút do dự. Giang hồ đang chờ đợi, và những bí mật về thân thế của hắn cũng vậy.",
      },
      {
        title: "Ngôi làng bên sườn núi",
        content:
          "Sau ba ngày đi bộ, Lý Phong đến được một ngôi làng nhỏ nằm nép mình bên sườn núi. Khói bếp bay lên từ những mái nhà tranh, tiếng trẻ con nô đùa vang vọng khắp con đường đất. Đây là lần đầu tiên hắn thấy cảnh sinh hoạt của người đời sau bao năm sống ẩn dật.\n\nTại quán trọ duy nhất trong làng, hắn nghe được những lời bàn tán về một cuộc tranh đoạt bí kíp võ công đang khuấy động cả vùng Giang Nam. Các đại môn phái đều cử cao thủ xuống núi, không khí căng thẳng bao trùm khắp các nẻo đường.\n\nÔng chủ quán trọ, một lão nhân tóc bạc, nhìn thanh kiếm gỉ sét bên hông Lý Phong rồi khẽ nhíu mày. \"Thanh kiếm này... ta từng thấy nó trong một bức tranh cổ.\" Lý Phong giật mình, nhưng trước khi kịp hỏi thêm, lão nhân đã lặng lẽ quay vào trong bếp, để lại một câu hỏi lớn lơ lửng trong không khí.",
      },
      {
        title: "Thanh kiếm gỉ sét",
        content:
          "Đêm đó, Lý Phong nằm trằn trọc không ngủ được. Hắn rút thanh kiếm ra khỏi vỏ, ánh trăng chiếu lên lưỡi kiếm loang lổ vết gỉ, nhưng đâu đó vẫn ánh lên một tia sáng kỳ lạ mà hắn chưa từng để ý trước đây.\n\nKhi ngón tay chạm vào chuôi kiếm, một luồng hơi ấm bất ngờ lan tỏa khắp cơ thể, và trong đầu hắn hiện lên hình ảnh mơ hồ: một trận chiến long trời lở đất, một người đàn ông mặc áo trắng đứng giữa biển lửa, tay cầm chính thanh kiếm này.\n\nLý Phong choàng tỉnh, mồ hôi lạnh toát khắp lưng. \"Đây không phải một thanh kiếm bình thường,\" hắn thì thầm. Càng lúc hắn càng cảm thấy thân thế của mình, và cả thanh kiếm gỉ sét này, đều ẩn chứa một bí mật lớn lao mà hắn chưa đủ sức để đối mặt.",
      },
      {
        title: "Cuộc gặp gỡ định mệnh",
        content:
          "Sáng hôm sau, khi Lý Phong chuẩn bị rời làng, một bóng người áo đỏ bất ngờ xuất hiện chắn ngang đường núi. Đó là một nữ tử trẻ tuổi, ánh mắt sắc bén như dao, tay cầm trường kiếm sáng loáng — trái ngược hoàn toàn với thanh kiếm cũ kỹ của hắn.\n\n\"Ngươi chính là truyền nhân của Vô Danh kiếm phái?\" nàng hỏi, giọng nói lạnh lùng nhưng không giấu được vẻ tò mò. Lý Phong sững người — đây là lần đầu tiên có ai nhắc đến cái tên môn phái mà sư phụ hắn chưa từng kể.\n\nHai người đối mặt nhau giữa con đường núi vắng, gió thổi làm tà áo đỏ của nàng bay phấp phới. Sau một hồi im lặng, nàng thu kiếm lại, khẽ nói: \"Ta là Tần Nhược Vy, phái Thanh Vân. Nếu ngươi thật sự mang trong mình huyết mạch đó, con đường phía trước sẽ không hề bằng phẳng.\"",
      },
      {
        title: "Bí mật trong thư phòng",
        content:
          "Tần Nhược Vy dẫn Lý Phong đến một thư phòng bí mật nằm sâu trong hang núi, nơi cất giữ những cuốn cổ thư mà phái Thanh Vân đã bảo vệ qua nhiều thế hệ. Bụi phủ dày trên từng giá sách, ánh nến leo lét soi rọi những hàng chữ cổ xưa.\n\nNàng lật mở một cuốn sách da cũ, chỉ vào bức tranh vẽ người đàn ông áo trắng cầm kiếm — giống hệt hình ảnh hiện lên trong đầu Lý Phong đêm qua. \"Đây là Kiếm Thánh, người sáng lập ra Vô Danh kiếm phái, cũng là người duy nhất từng đánh bại cả ba đại môn phái hợp lực.\"\n\n\"Và thanh kiếm của ngươi,\" nàng tiếp lời, giọng trầm xuống, \"chính là thanh kiếm mà Kiếm Thánh đã dùng trong trận chiến cuối cùng, trước khi biến mất không dấu vết. Nhiều người đã tìm kiếm nó suốt hai mươi năm qua.\" Lý Phong nhìn xuống thanh kiếm gỉ sét trong tay, lòng ngổn ngang trăm mối — hóa ra thân thế của hắn còn lớn lao hơn những gì hắn từng tưởng tượng.",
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
