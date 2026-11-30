// Dữ liệu Account Game (Liên Quân Mobile & Delta Force) và Dịch vụ Game chính thức của HcuGaming

const ACCOUNTS = [
  {
    id: "LQ-001",
    game: "lien-quan",
    gameLabel: "Liên Quân Mobile",
    title: "Acc Reg Bộ 3 Cực Phẩm: Zata S-Dreamer • Laville S-Dreamer • Lauriel Thiên Nữ Dạ Ưng",
    rank: "Acc Reg • Lv.16 (Trắng TT)",
    stats: [
      "Zata S-Dreamer (Tác Gia Đương Đại)",
      "Laville S-Dreamer (Chiến Thần MOBA)",
      "Lauriel Thiên Nữ Dạ Ưng",
      "29 Tướng • 20 Skin",
      "100 Uy Tín • 75% Tỉ lệ thắng"
    ],
    description:
      "Siêu phẩm Acc Reg trắng thông tin (Lv.16, mới đấu 8 trận – Winrate 75%, 100 Uy tín) sở hữu sẵn 3 skin cực hot cho Mid & AD: Zata S-Dreamer (Tác Gia Đương Đại), Laville S-Dreamer (Chiến Thần MOBA) và Lauriel Thiên Nữ Dạ Ưng. Tổng 29 tướng – 20 trang phục, hồ sơ sạch tinh để anh em mua về tự tay leo rank và đổi mật khẩu ngay!",
    price: 200000,
    badge: "ACC REG VIP",
    icon: "🔥",
    themeColor: "#1a2844",
    coverImage: "images/lq-001-skins.jpg",
    gallery: [
      "images/lq-001-skins.jpg",
      "images/lq-001-profile.jpg"
    ]
  }
];

const SERVICES = [];

// Dữ liệu khởi tạo Phụ kiện Gaming Shopee Affiliate (Quản lý thêm/sửa link hoa hồng trong /admin)
const GEAR_ITEMS = [
  {
    id: "GEAR-01",
    category: "tai-nghe",
    categoryLabel: "Tai nghe Gaming",
    name: "Tai Nghe Gaming Chụp Tai 7.1 Có Mic Lọc Ồn (Chuyên Nghe Tiếng Chân Delta Force)",
    description: "Âm thanh vòm 7.1 định hướng bước chân rõ nét, micro đàm thoại Discord trong trẻo, đệm tai êm không đau khi chơi lâu.",
    priceText: "299.000đ – 590.000đ",
    badge: "Shopee Mall",
    icon: "🎧",
    imageUrl: "",
    affiliateUrl: "https://shopee.vn/search?keyword=tai%20nghe%20gaming%207.1",
    visible: true
  },
  {
    id: "GEAR-02",
    category: "chuot",
    categoryLabel: "Chuột Gaming",
    name: "Chuột Gaming Không Dây Siêu Nhẹ 3 Mode (Cảm Biến PAW3395)",
    description: "Trọng lượng siêu nhẹ ~55g, mắt đọc chính xác không delay, pin trâu, chuyên trị FPS bắn Delta Force.",
    priceText: "450.000đ – 850.000đ",
    badge: "Bán chạy",
    icon: "🖱️",
    imageUrl: "",
    affiliateUrl: "https://shopee.vn/search?keyword=chuot%20gaming%20paw3395",
    visible: true
  },
  {
    id: "GEAR-03",
    category: "ban-phim",
    categoryLabel: "Bàn phím cơ",
    name: "Bàn Phím Cơ Gaming 75% / TKL Switch Mượt (Hotswap + LED RGB)",
    description: "Phản hồi phím cực nhạy, nhỏ gọn chừa nhiều không gian di chuột, hỗ trợ thay switch dễ dàng.",
    priceText: "520.000đ – 990.000đ",
    badge: "Đề xuất",
    icon: "⌨️",
    imageUrl: "",
    affiliateUrl: "https://shopee.vn/search?keyword=ban%20phim%20co%20gaming%2075",
    visible: true
  }
];
