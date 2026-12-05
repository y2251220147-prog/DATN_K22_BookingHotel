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
    text: `**Hội An.** Dạo ${hoiAn} qua ${japaneseBridge}, tham quan các tuyến phố quanh sông Hoài và thử cao lầu. Nếu về Đà Nẵng buổi tối, nên sắp xếp phương tiện về trước.`,
  },
  hue: {
    keywords: ["huế", "hue", "đại nội", "lăng khải định", "lăng tự đức"],
    text: `**Huế.** Nếu đi về trong ngày từ Đà Nẵng, nên dành trọn ngày cho ${mapLink("Đại Nội Huế")}, ${mapLink("chùa Thiên Mụ", "Chùa Thiên Mụ, Huế")} và ${mapLink("lăng Khải Định", "Lăng Khải Định, Huế")}.`,
  },
};

const COAST = [
  "Sơn Trà, Mỹ Khê và sông Hàn",
  `- **Sáng:** Tham quan ${linhUng} ở Sơn Trà.`,
  `- **Trưa và chiều:** Ăn mì Quảng, về DAU Hotel nhận phòng nếu đã đến giờ, rồi dạo ${myKhe}.`,
  `- **Tối:** Ăn hải sản ven biển hoặc bánh xèo, sau đó đi dạo ${bachDang} và ngắm ${dragonBridge}.`,
];

const HOI_AN = [
  "Ngũ Hành Sơn và Hội An",
  `- **Sáng:** Từ khách sạn đi ${marbleMountains}, rồi tiếp tục đến Hội An.`,
  `- **Trưa và chiều:** Thử cao lầu, đi bộ qua ${hoiAn} và ghé ${japaneseBridge}.`,
  "- **Tối:** Ăn cơm gà hoặc bánh mì Hội An, dạo ven sông Hoài rồi trở về DAU Hotel.",
];

const BA_NA = [
  "Bà Nà Hills",
  `- **Sáng:** Khởi hành đến ${baNa}, dành thời gian tham quan Cầu Vàng.`,
  "- **Trưa và chiều:** Ăn trưa tại khu tham quan, rồi dạo Làng Pháp nếu còn thời gian.",
  "- **Tối:** Về Đà Nẵng, ăn bánh tráng cuốn thịt heo hoặc bún chả cá.",
];

const DEPARTURE = [
  "Trung tâm Đà Nẵng trước khi trả phòng",
  `- **Sáng:** Ăn bún chả cá, rồi ghé ${chamMuseum} hoặc ${conMarket} mua quà.`,
  "- **Trưa:** Về khách sạn lấy đồ và trả phòng. Nếu còn thời gian trước chuyến về, có thể ăn trưa ở trung tâm.",
];

const ITINERARY_DAYS = {
  1: [COAST],
  2: [COAST, DEPARTURE],
  3: [COAST, HOI_AN, DEPARTURE],
  4: [COAST, BA_NA, HOI_AN, DEPARTURE],
};

const ITINERARY_KEYWORDS = ["lịch trình", "lộ trình", "hành trình", "kế hoạch du lịch", "itinerary"];
const STANDARD_ITINERARY = /^(?:(?:cho (?:tôi|mình|em)|lên|lập|gợi ý(?: (?:cho )?(?:tôi|mình|em))?) )?(?:1 |một )?(?:lịch trình|lộ trình|hành trình|kế hoạch) (?:du lịch )?(?:đà nẵng )?\d{1,2} ngày(?: \d{1,2} đêm)?(?: (?:ăn uống|ăn uốn|tham quan|ở đâu|đi đâu|đà nẵng|tại đà nẵng|nếu (?:tôi|mình|em) ở khách sạn này|từ dau hotel))*$/u;
const FOOD_CONSTRAINTS = ["dị ứng", "ăn chay", "thuần chay", "kiêng", "không ăn", "không hải sản", "không thịt", "halal"];
const ITINERARY_CONSTRAINTS = ["không", "chỉ", "ngân sách", "tiết kiệm", "giá", "tiền", "người cao tuổi", "trẻ em", "trẻ nhỏ", "em bé", "xe lăn", "hôm nay", "ngày mai", "thời tiết", "mưa"];

function formatItinerary(days, nights) {
  const stay = `${days} ngày${nights ? ` ${nights} đêm` : ""}`;
  const sections = ITINERARY_DAYS[days].map(([title, ...activities], index) =>
    [`**Ngày ${index + 1} · ${title}**`, ...activities].join("\n"),
  );
  return [
    `**Lịch trình Đà Nẵng ${stay} từ DAU Hotel**`,
    ...sections,
    days === 3 ? `Nếu thích Cầu Vàng, bạn có thể dành ngày 2 cho ${baNa} thay cho Hội An.` : null,
    "Bạn nên cân lại ngày đầu và ngày cuối theo giờ đến, giờ về, rồi kiểm tra giờ mở cửa và giá vé trước khi đi.",
  ].filter(Boolean).join("\n\n");
}

export function getTravelAdvice(message) {
  const normalized = message.normalize("NFC").toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();
  const hasTerm = (word) => ` ${normalized} `.includes(` ${word} `);
  const topics = Object.values(TRAVEL_TOPICS).filter(({ keywords }) => keywords.some(hasTerm));
  const duration = normalized.match(/(?:^| )(\d{1,2}) ngày(?: (\d{1,2}) đêm)?(?: |$)/u);
  const wantsItinerary = ITINERARY_KEYWORDS.some(hasTerm) && (duration || topics.length);
  if (!topics.length && !wantsItinerary) return null;

  const days = Number(duration?.[1]);
  const nights = Number(duration?.[2] ?? 0);
  const itinerary = wantsItinerary && ITINERARY_DAYS[days] && (!duration?.[2] || nights === days - 1)
    ? formatItinerary(days, nights)
    : null;
  if (itinerary && STANDARD_ITINERARY.test(normalized)) return { quickReply: itinerary };

  const knowledge = [...topics];
  if (wantsItinerary && !knowledge.includes(TRAVEL_TOPICS.attractions)) knowledge.push(TRAVEL_TOPICS.attractions);
  const context = knowledge.map(({ text }) => text).join("\n\n");
  const hasFoodConstraints = FOOD_CONSTRAINTS.some(hasTerm);
  if (wantsItinerary) {
    const canShareTemplate = itinerary && !hasFoodConstraints &&
      !ITINERARY_CONSTRAINTS.some(hasTerm) && !topics.includes(TRAVEL_TOPICS.hue);
    return {
      context,
      fallbackReply: canShareTemplate
        ? `Mình có thể gửi lịch trình tham khảo dưới đây trong lúc chưa điều chỉnh được theo yêu cầu riêng của bạn.\n\n${itinerary}`
        : `Mình chưa lập được lịch trình riêng cho yêu cầu này. Bạn có thể tham khảo ${mapLink("bản đồ du lịch Đà Nẵng", "Điểm tham quan tại Đà Nẵng")} để xem các điểm trên cùng một tuyến.`,
    };
  }

  return {
    context,
    fallbackReply: hasFoodConstraints
      ? "Mình chưa xác nhận được quán hoặc món phù hợp với yêu cầu ăn uống của bạn. Bạn nên hỏi quán về thành phần và cách chế biến trước khi chọn."
      : context,
  };
}
