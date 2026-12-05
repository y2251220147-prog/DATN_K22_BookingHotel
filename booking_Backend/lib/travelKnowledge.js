function mapLink(label, search = label) {
  return `[${label}](https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(search)})`;
}

// Địa điểm và món ăn tham khảo từ cẩm nang Vietnam Tourism.
const myKhe = mapLink("biển Mỹ Khê", "Biển Mỹ Khê, Đà Nẵng");
const linhUng = mapLink("chùa Linh Ứng", "Chùa Linh Ứng Bãi Bụt, Sơn Trà, Đà Nẵng");
const dragonBridge = mapLink("cầu Rồng", "Cầu Rồng, Đà Nẵng");
const bachDang = mapLink("đường Bạch Đằng", "Đường Bạch Đằng, Đà Nẵng");
const chamMuseum = mapLink("Bảo tàng Điêu khắc Chăm", "Bảo tàng Điêu khắc Chăm, Đà Nẵng");
const conMarket = mapLink("chợ Cồn", "Chợ Cồn, Đà Nẵng");
const marbleMountains = mapLink("Ngũ Hành Sơn", "Danh thắng Ngũ Hành Sơn, Đà Nẵng");
const hoiAn = mapLink("phố cổ Hội An");
const japaneseBridge = mapLink("Chùa Cầu", "Chùa Cầu, Hội An");
const baNa = mapLink("Bà Nà Hills", "Sun World Bà Nà Hills, Đà Nẵng");

const TRAVEL_TOPICS = {
  food: {
    keywords: ["ăn gì", "ăn ở đâu", "ăn sáng ở đâu", "ăn trưa ở đâu", "ăn tối ở đâu", "ăn uống", "ăn uốn", "món", "đặc sản", "ẩm thực", "hải sản", "quán", "cà phê", "food", "eat"],
    text: `**Ăn gì ở Đà Nẵng?** Thử mì Quảng, bún chả cá, bánh tráng cuốn thịt heo hoặc bánh xèo. Có thể ghé ${conMarket} để ăn vặt, hoặc tìm quán hải sản ven ${myKhe}. Nên xem giờ mở cửa và hỏi giá trước khi gọi món tính theo cân.`,
  },
  attractions: {
    keywords: ["địa điểm", "tham quan", "đi đâu", "đi chơi", "vui chơi", "check in", "du lịch", "biển", "cầu rồng", "bà nà", "sơn trà", "ngũ hành sơn", "attraction", "sightseeing"],
    text: `**Tham quan Đà Nẵng.** Đi ${linhUng} ở bán đảo Sơn Trà và ${myKhe} nếu thích biển. Buổi tối có thể dạo ${bachDang} và ngắm ${dragonBridge}. Nếu thích văn hóa, ghé ${chamMuseum} hoặc ${marbleMountains}. Dành một ngày riêng nếu muốn đi ${baNa}.`,
  },
  hoiAn: {
    keywords: ["hội an", "hoi an", "phố cổ", "cù lao chàm", "rừng dừa"],
    text: `**Hội An.** ${hoiAn}, ${japaneseBridge} và sông Hoài có thể kết hợp trong cùng một buổi. Món địa phương gồm cao lầu, cơm gà và bánh mì Hội An. Nếu về Đà Nẵng buổi tối, nên sắp xếp phương tiện về trước.`,
  },
  hue: {
    keywords: ["huế", "hue", "đại nội", "lăng khải định", "lăng tự đức"],
    text: `**Huế.** Nếu đi về trong ngày từ Đà Nẵng, nên dành trọn ngày cho ${mapLink("Đại Nội Huế")}, ${mapLink("chùa Thiên Mụ", "Chùa Thiên Mụ, Huế")} và ${mapLink("lăng Khải Định", "Lăng Khải Định, Huế")}.`,
  },
};

const ITINERARY_KEYWORDS = ["lịch trình", "lộ trình", "hành trình", "kế hoạch du lịch", "itinerary"];
const FOOD_PLACES = [
  // Cổng thông tin du lịch Đà Nẵng: https://danangfantasticity.com/tin-tuc/mi-quang-cung-ba-dac-san-da-nang-vao-top-100-mon-an-ngon-nhat-viet-nam-cua-tasteatlas
  `${mapLink("Mì Quảng 1A", "Mì Quảng 1A, 1A Hải Phòng, Đà Nẵng")} · 1A Hải Phòng.`,
  // Cẩm nang ẩm thực của Cục Du lịch Quốc gia Việt Nam: https://vietnam.travel/vi/things-to-do/foodie-guide-da-nang/
  `${mapLink("Bánh xèo Bà Dưỡng", "Bánh xèo Bà Dưỡng, 280/23 Hoàng Diệu, Đà Nẵng")} · 280/23 Hoàng Diệu.`,
  `${mapLink("Bún chả cá Bà Hờn", "Bún chả cá Bà Hờn, 113/3 Nguyễn Chí Thanh, Đà Nẵng")} · 113/3 Nguyễn Chí Thanh.`,
];

export function getTravelKnowledge(message) {
  const normalized = ` ${message.normalize("NFC").toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim()} `;
  const hasTerm = (word) => normalized.includes(` ${word} `);
  const itinerary = ITINERARY_KEYWORDS.some(hasTerm);
  const wantsPlaceDetails = /địa chỉ|tên quán|quán (?:ăn |cà phê )?nào|nhà hàng nào|gần (?:khách sạn|đây)|ăn (?:(?:sáng|trưa|tối) )?ở đâu/i.test(normalized);
  const topics = new Set(Object.values(TRAVEL_TOPICS).filter(({ keywords }) => keywords.some(hasTerm)));
  if (itinerary) {
    topics.add(TRAVEL_TOPICS.attractions);
    topics.add(TRAVEL_TOPICS.food);
    topics.add(TRAVEL_TOPICS.hoiAn);
  }
  const notes = [...topics].map(({ text }) => text);
  if (wantsPlaceDetails && topics.has(TRAVEL_TOPICS.food)) {
    notes.push(`Địa chỉ quán ăn tham khảo tại Đà Nẵng:\n${FOOD_PLACES.join("\n")}`);
  }
  return { itinerary, wantsPlaceDetails, text: notes.join("\n") };
}
