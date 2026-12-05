import { ChatPromptTemplate } from "@langchain/core/prompts";
import { RunnableSequence } from "@langchain/core/runnables";
import axios from "axios";
import { ModelAi, callChatModel } from "../lib/ApiKeyModel.js";
import { detectIntent } from "../lib/DetectIntent.js";
import WeatherHeader from "../lib/Weather.js";
import { generateBlogDraft } from "../lib/blog-draft.js";
import { prisma } from "../lib/client.js";
import { getDateRange } from "../lib/dateRange.js";
import { formatPrice } from "../lib/format.js";
import { searchNearbyPlaces } from "../lib/googleMap.js";
import { getTravelAdvice } from "../lib/travelKnowledge.js";
import { getChatSession, saveChatTurn } from "../repositories/chatSession.repo.js";
import {
  extractEmail,
  extractLimitFromMessage,
  formatNaturalText,
  formatRoomTablePayload,
  safeJsonParse,
} from "../lib/suportAi.js";
import {
  checkRoomAVAILABLE,
  getRoom,
  getRoomType,
  getRoomTypeRates,
  MiniStatsRepo,
} from "../repositories/openai.repo.js";

const llm1 = new ModelAi();

// const llm = new DeepSeekLLM();

const hotelInfo = {
  name: "DAU Hotel",
  address: "Trường Đại học Kiến trúc Đà Nẵng, 566 Núi Thành, Hải Châu, Đà Nẵng",
  phone: "0795677494",
  email: "[EMAIL_ADDRESS]",
  checkInTime: "14:00",
  checkOutTime: "12:00",
  amenities: ["Hồ bơi", "Gym", "Spa", "Nhà hàng", "Bar", "Wifi miễn phí"],
  policies: {
    cancellation: "Hủy miễn phí trước 24h",
    deposit: "Đặt cọc 30%",
    pets: "Không cho phép thú cưng",
  },
};

const ROOM_SAMPLE_SIZE = 8;
const RATE_LIST_SIZE = 20;
const ROOM_SUGGESTION_LIMIT = 3;
const ROOM_LOOKUP_TIMEOUT_MS = 3000;
const WEATHER_LOOKUP_TIMEOUT_MS = 1800;
const CHAT_TIMEOUT_MS = 20_000;
let pendingRooms;
let pendingRoomRates;
let cachedWeather;
let pendingWeather;

function getRoomContext() {
  // Chia sẻ truy vấn đang chạy giữa các yêu cầu đến cùng lúc.
  pendingRooms ??= getRoom(ROOM_SAMPLE_SIZE + 1)
    .then(async (rooms) => ({
      roomInfo: rooms.slice(0, ROOM_SAMPLE_SIZE),
      count: rooms.length <= ROOM_SAMPLE_SIZE ? rooms.length : (await checkRoomAVAILABLE()).count,
    }))
    .finally(() => { pendingRooms = undefined; });
  return pendingRooms;
}

async function withDeadline(operation, timeout) {
  let timer;
  try {
    return await Promise.race([
      operation,
      new Promise((resolve) => {
        timer = setTimeout(() => resolve(null), timeout);
      }),
    ]);
  } finally {
    clearTimeout(timer);
  }
}

function getRoomContextWithDeadline(includeTypes) {
  return withDeadline(
    Promise.all([
      getRoomContext(),
      includeTypes ? getRoomType(10).catch(() => null) : null,
    ]).then(([context, roomTypeInfo]) => ({ ...context, roomTypeInfo })),
    ROOM_LOOKUP_TIMEOUT_MS,
  );
}

function getWeatherContext() {
  if (cachedWeather?.expiresAt > Date.now()) return cachedWeather.data;
  pendingWeather ??= WeatherHeader()
    .then((data) => {
      cachedWeather = { data, expiresAt: Date.now() + 120_000 };
      return data;
    })
    .finally(() => { pendingWeather = undefined; });
  return pendingWeather;
}

function getQuickHotelReply(message) {
  const normalized = message.toLowerCase().replace(/[?!.]+$/, "").trim();
  if (/^(giờ nhận phòng và trả phòng|giờ nhận phòng và trả phòng là mấy giờ|giờ check-in\/out)$/.test(normalized)) {
    return `Giờ nhận phòng là **${hotelInfo.checkInTime}**, giờ trả phòng là **${hotelInfo.checkOutTime}**.`;
  }
  if (/^(tiện ích khách sạn|khách sạn có những tiện ích gì)$/.test(normalized)) {
    return `DAU Hotel có ${hotelInfo.amenities.join(", ")}.`;
  }
  if (/^(hướng dẫn đặt phòng|tôi muốn đặt phòng, hướng dẫn tôi các bước)$/.test(normalized)) {
    return "Bạn hãy chọn phòng trên website, chọn ngày nhận và ngày trả, rồi bấm **Đặt phòng ngay**. Nếu chưa đăng nhập, hãy đăng nhập và kiểm tra lại thông tin trước khi xác nhận.";
  }
  return null;
}

function getRoomImageSource(imageUrl) {
  if (typeof imageUrl !== "string") return null;
  const source = imageUrl.trim();
  const isLocal = /^\/(?![/\\])/.test(source) && !source.includes("\\");
  if (!isLocal && !/^https?:\/\//i.test(source)) return null;

  try {
    const url = new URL(source, "https://image.invalid");
    if (url.username || url.password) return null;
    const image = isLocal ? url.pathname + url.search + url.hash : url.href;
    return image.replace(/</g, "%3C").replace(/>/g, "%3E");
  } catch {
    return null;
  }
}

function formatAvailableRooms({ roomInfo, count }) {
  if (count === 0) {
    return "Hiện chưa có phòng ở trạng thái sẵn sàng. Bạn có thể chọn ngày trên website để kiểm tra phòng cho kỳ lưu trú của mình.";
  }

  const origin = process.env.FRONTEND_URL?.replace(/\/$/, "") ?? "";
  const rooms = roomInfo.map((room) => {
    const link = `${origin}/rooms/${room.roomType.id}/${room.id}`;
    const roomLabel = `Phòng ${room.roomNumber}`.replace(/\s+/g, " ").replace(/[\\[\]]/g, "\\$&");
    const details = `- [${roomLabel}](${link}) · ${room.roomType.name} · Giá tham khảo ${formatPrice(room.originalPrice)}/đêm.`;
    const image = getRoomImageSource(room.images?.[0]?.imageUrl);
    return image ? `${details}\n\n  ![Ảnh ${roomLabel}](<${image}>)` : details;
  });
  const sample = count > roomInfo.length ? ` Dưới đây là ${roomInfo.length} phòng để bạn tham khảo.` : "";
  return [
    `Hiện có **${count} phòng** ở trạng thái sẵn sàng.${sample}`,
    rooms.join("\n"),
    "Hãy chọn ngày nhận và trả phòng trên website để xem giá và kiểm tra phòng trống cho kỳ lưu trú.",
  ].join("\n\n");
}

function getGuestCountForRoomSuggestion(message) {
  // Chỉ nhận câu hỏi về sức chứa thuần túy. Ngày ở hoặc các yêu cầu khác cần được xử lý theo cả câu hỏi.
  const question = message.normalize("NFC").toLowerCase().trim()
    .replace(/^["'“‘]+|["'”’.!?]+$/g, "").trim().replace(/\s+/g, " ");
  const guestsFirst = /^(?:(?:tôi|mình|em|chúng tôi|gia đình(?: tôi| mình)?|nhóm(?: tôi| mình)?) )?(?:đi (?:cùng )?)?(?:gia đình )?(?:có )?(\d{1,5}) (?:người|khách),?(?: thì)? (?:nên chọn|nên đặt|nên ở|chọn|đặt|ở) (?:loại )?phòng nào$/;
  const roomRequest = question.replace(
    /^(?:(?:gợi ý|tư vấn|tìm)(?: (?:cho )?(?:tôi|mình|em))?|cho (?:tôi|mình|em)(?: xem)?|(?:tôi|mình|em) (?:cần|muốn tìm)|nên (?:chọn|đặt)) /,
    "",
  );
  const roomFirst = /^(?:(?:1|một) )?(?:loại )?phòng (?:nào )?(?:phù hợp )?cho (\d{1,5}) (?:người|khách)$/;
  return Number(question.match(guestsFirst)?.[1] ?? roomRequest.match(roomFirst)?.[1]) || null;
}

async function getRoomRateReply(guestCount = null) {
  pendingRoomRates ??= getRoomTypeRates().finally(() => {
    pendingRoomRates = undefined;
  });
  const rates = await withDeadline(pendingRoomRates, ROOM_LOOKUP_TIMEOUT_MS).catch(() => null);
  if (rates === null) {
    return "Mình chưa đọc được bảng giá phòng. Bạn có thể thử lại hoặc kiểm tra giá khi chọn ngày trên website.";
  }
  if (rates.length === 0) {
    return "Hiện chưa có giá phòng tham khảo. Bạn có thể chọn ngày lưu trú trên website hoặc liên hệ lễ tân.";
  }

  const suggestions = guestCount
    ? rates.filter(({ maxOccupancy }) => maxOccupancy >= guestCount)
      .sort((a, b) => a.maxOccupancy - b.maxOccupancy || a.minimum - b.minimum)
      .slice(0, ROOM_SUGGESTION_LIMIT)
    : rates.slice(0, RATE_LIST_SIZE);
  if (suggestions.length === 0) {
    return `Mình chưa tìm thấy loại phòng có sức chứa **${guestCount} người** trong danh sách. Bạn có thể xem phương án đặt nhiều phòng hoặc liên hệ lễ tân để được tư vấn.`;
  }

  const origin = process.env.FRONTEND_URL?.replace(/\/$/, "") ?? "";
  const lines = suggestions.map(({ id, name, minimum, maximum, maxOccupancy }) => {
    const label = name.replace(/\s+/g, " ").replace(/[\\[\]]/g, "\\$&");
    const minPrice = formatPrice(minimum);
    const price = minimum === maximum ? minPrice : `${minPrice} – ${formatPrice(maximum)}`;
    const capacity = guestCount ? `Tối đa **${maxOccupancy} khách** · ` : "";
    return `- [${label}](${origin}/rooms/${encodeURIComponent(id)}): ${capacity}**${price}/đêm**.`;
  });
  if (guestCount) {
    return [
      `Với **${guestCount} người**, bạn có thể tham khảo các loại phòng sau theo sức chứa.`,
      lines.join("\n"),
      "Giá trên là giá tham khảo theo đêm. Hãy chọn ngày nhận và trả phòng để kiểm tra phòng trống và giá thực tế.",
    ].join("\n\n");
  }

  const heading = rates.length > RATE_LIST_SIZE
    ? `**Giá phòng tham khảo** (${RATE_LIST_SIZE} loại phòng):`
    : "**Giá phòng tham khảo theo loại phòng:**";
  return [
    heading,
    lines.join("\n"),
    "Đây là giá gốc theo đêm. Giá đặt thực tế có thể thay đổi theo ngày lưu trú và ưu đãi. Hãy chọn ngày nhận và trả phòng trên website để xem giá áp dụng.",
  ].join("\n\n");
}

export async function OpenAIService(message, sessionId) {
  const previous = await getChatSession(sessionId);
  const detected = detectIntent(message);
  const followUp = /^(còn|thế còn|vậy còn|thêm|chi tiết|cụ thể|rõ hơn|what about|how about)(\s|$)/i.test(message);
  const intent = detected === "general" && followUp ? previous.intent ?? detected : detected;

  const quickReply = getQuickHotelReply(message);
  if (quickReply) {
    const history = await saveChatTurn(sessionId, previous, "hotel_info", message, quickReply);
    return { reply: quickReply, history };
  }

  const wantsRoomRates = /^(bảng giá phòng|(?:cho tôi xem )?bảng giá các loại phòng(?: tại khách sạn)?(?: là bao nhiêu)?|giá phòng|cho tôi xem bảng giá phòng)[.!?]*$/i.test(message);
  const guestCount = getGuestCountForRoomSuggestion(message);
  if (wantsRoomRates || guestCount) {
    const reply = await getRoomRateReply(guestCount);
    const history = await saveChatTurn(sessionId, previous, "room", message, reply);
    return { reply, history };
  }

  const travelAdvice = getTravelAdvice(message);
  if (travelAdvice?.quickReply) {
    const history = await saveChatTurn(sessionId, previous, "nearby", message, travelAdvice.quickReply);
    return { reply: travelAdvice.quickReply, history };
  }

  const wantsMap = intent === "nearby" && !travelAdvice;
  const wantsRoomList = /^(phòng còn trống|cho tôi xem danh sách phòng còn trống hiện tại)[.!?]*$/i.test(message);
  const [roomResult, mapResult, weatherResult] = await Promise.allSettled([
    intent === "room" ? getRoomContextWithDeadline(!wantsRoomList) : null,
    wantsMap ? searchNearbyPlaces(message) : null,
    intent === "weather" || wantsMap
      ? withDeadline(getWeatherContext(), WEATHER_LOOKUP_TIMEOUT_MS)
      : null,
  ]);
  const roomContext = roomResult.status === "fulfilled" ? roomResult.value : null;
  const roomInfo = roomContext?.roomInfo;
  const roomTypeInfo = roomContext?.roomTypeInfo;
  const searchPlaces = mapResult.status === "fulfilled" ? mapResult.value : null;
  const weatherInfo = weatherResult.status === "fulfilled" ? weatherResult.value : null;

  if (roomContext && wantsRoomList) {
    const reply = formatAvailableRooms(roomContext);
    const history = await saveChatTurn(sessionId, previous, intent, message, reply);
    return { reply, history };
  }

  let reply;
  try {
    const systemPrompt = `
=== HƯỚNG DẪN TRẢ LỜI ===
Bạn là lễ tân khách sạn chuyên nghiệp.
Khi trả lời khách, hãy tuân theo các quy tắc sau:

1. **Cấu trúc câu trả lời**:
   - Chào hỏi thân thiện (nếu là tin nhắn đầu)
   - Trả lời chính xác câu hỏi
   - Bổ sung thông tin liên quan (nếu hữu ích)
   - Hỏi lại nếu cần thêm thông tin

2. **Khi giới thiệu phòng**:
   - hãy giới thiệu những loại phòng có sẵn
   - Tên Phòng
   - Diện tích
   - Số người tối đa
   - Tiện nghi nổi bật
   - Hình ảnh Phòng
   - Gợi ý xem thêm tại website

3. **Khi giới thiệu địa điểm**:
   - Tên địa điểm
   - Khoảng cách từ khách sạn
   - Đánh giá (nếu có)
   - Link Google Maps (hiển thị đường link cho khách hàng click vào)

4. **Emoji phù hợp**: 🏨 🛏️ 🌊 ☀️ 🌧️ ⭐ 📍 🚗 🍽️

5. **Tone**: Thân thiện, chuyên nghiệp, nhiệt tình nhưng không lan man.
   - Nếu câu hỏi không liên quan, trả lời ngắn gọn và hướng khách quay lại chủ đề khách sạn.
   - Tư vấn về khách sạn, đặt phòng, ăn uống và du lịch ở Đà Nẵng cùng các điểm lân cận như Hội An, Huế.
   - Không tự bịa thông tin ngoài dữ liệu.
   - Khi khách hỏi tiếp chi tiết, trả lời cụ thể dựa trên dữ liệu có sẵn.

Trả lời ngắn gọn và đi thẳng vào câu hỏi. Không lặp lại lời giới thiệu.

=== THÔNG TIN KHÁCH SẠN ===
- Tên: ${hotelInfo.name}
- Địa chỉ: ${hotelInfo.address}
- Hotline: ${hotelInfo.phone}
- Website: [website](${process.env.FRONTEND_URL})
- Check-in: ${hotelInfo.checkInTime} | Check-out: ${hotelInfo.checkOutTime}
- Tiện ích: ${hotelInfo.amenities.join(", ")}
- Chính sách hủy: ${hotelInfo.policies.cancellation}
- Đặt cọc: ${hotelInfo.policies.deposit}
`;

    // 5️⃣ TẠO PROMPT ĐỘNG DỰA TRÊN DỮ LIỆU CÓ
    let contextData = `Hôm nay là ${new Date().toLocaleDateString("vi-VN")}.`;
    if (travelAdvice?.context) {
      contextData += `\n\n=== CẨM NANG DU LỊCH ĐÀ NẴNG ===\n${travelAdvice.context}`;
    }

    // ===== THÊM THÔNG TIN PHÒNG (NẾU CÓ) =====
    if (roomContext) {
      contextData += `\nHiện có ${roomContext.count} phòng ở trạng thái sẵn sàng. Trạng thái hiện tại không xác nhận còn phòng theo ngày khách chọn.`;
      if (roomContext.count > ROOM_SAMPLE_SIZE) {
        contextData += `\nDanh sách dưới đây chỉ là ${ROOM_SAMPLE_SIZE} ví dụ.`;
      }
    } else if (intent === "room") {
      contextData += "\nChưa lấy được dữ liệu phòng. Không suy đoán số lượng hoặc giá phòng.";
    }

    if (roomInfo && roomInfo.length > 0) {
      contextData += `\n\n=== DANH SÁCH PHÒNG ===\n`;
      contextData += roomInfo
        .map((r) => {
          const amenitiesList = r.roomType.amenities
            .map((item) => item.amenity.name)
            .join(", ");

          const imagesList = r.images?.length
            ? `![Hình ảnh phòng](${r.images[0].imageUrl})`
            : "Không có hình ảnh";

          const roomUrl = `${process.env.FRONTEND_URL}/rooms/${r.roomType.id}/${r.id}`;

          return `**Phòng ${r.roomNumber}**: ${formatPrice(r.originalPrice)}/đêm
- Loại Phòng: ${r.roomType.name}
- Tiện nghi: ${amenitiesList}
- Số Khách Tối Đa: ${r.roomType.maxOccupancy}
- Mô tả: ${r.roomType.description?.slice(0, 250) || "Không có mô tả"}
- Hình ảnh: ${imagesList}
- [Xem chi tiết phòng 100% phải có link phòng cho khách hàng truy cập](${roomUrl})`;
        })
        .join("\n\n");
    }

    if (roomTypeInfo && roomTypeInfo.length > 0) {
      contextData += `\n\n=== DANH SÁCH LOẠI PHÒNG ===\n${roomTypeInfo.join("\n\n")}`;
    }

    // ===== THÊM THÔNG TIN ĐỊA ĐIỂM (NẾU CÓ) =====
    if (searchPlaces && searchPlaces.length > 0) {
      contextData += `\n\n=== ĐỊA ĐIỂM GẦN KHÁCH SẠN ===\n`;
      contextData += searchPlaces
        .map(
          (p, index) =>
            `${index + 1}. **${p.ten || p.name}**
   - Địa chỉ: ${p.dia_chi ? `[Xem trên Google Maps](https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(p.dia_chi)})` : "Không có"}
   - Đánh giá: ${p.danh_gia ?? "chưa có đánh giá"} ⭐
   - Số đánh giá: ${p.so_danh_gia ? p.so_danh_gia + " lượt" : "Không có"}
   - Hình ảnh: ${p.hinh_anh || "Không có"}`,
        )
        .join("\n\n");
    }

    // ===== THÊM THÔNG TIN THỜI TIẾT (NẾU CÓ) =====
    if (weatherInfo) {
      contextData += `\n\n=== THỜI TIẾT & GỢI Ý ===
- Hình ảnh thời tiết: ${weatherInfo.icon}
- ${weatherInfo.isDay ? "Hôm nay là ngày" : "Hiện tại là ban đêm"} (${weatherInfo.localtime})
- Thời tiết tại Đà Nẵng: ${weatherInfo.text}, nhiệt độ ${weatherInfo.temp}°C

**Gợi ý dựa trên thời tiết:**
1. Nếu khách chỉ hỏi "gần khách sạn", chỉ hiển thị địa điểm trong bán kính 3km.
2. Nếu khách hỏi về lộ trình du lịch, có thể mở rộng phạm vi 20–30km quanh Đà Nẵng.
3. Ưu tiên các địa điểm nổi tiếng, được đánh giá cao, phù hợp thời tiết.
4. Với mỗi địa điểm, nêu rõ: Địa chỉ (kèm link Google Maps), Giờ mở cửa, Giá vé (nếu có), Hoạt động nổi bật.
5. Lưu ý: Không gợi ý khách sạn hoặc hotel nào khác và đưa lộ trình đi chơi thật chính xác (liệt kê ra những địa điểm nổi bật của Đà Nẵng).`;
    }

    // Giới hạn độ dài lịch sử gửi cho AI.
    const previousTurns = previous.history.slice(-4).map((entry) => {
      const role = entry.id?.includes("HumanMessage") ? "Khách" : "Lễ tân";
      return `${role}: ${String(entry.kwargs?.content ?? "").slice(0, 450)}`;
    }).join("\n");

    const userMessage = `${contextData}

QUAN TRỌNG: 
- Chỉ dùng thông tin từ dữ liệu trên. Không bịa thêm.
- Khi tư vấn du lịch hoặc ẩm thực, phải trả lời trực tiếp; luôn liệt kê tên địa điểm/quán, địa chỉ và link Google Maps nếu dữ liệu có sẵn. Không được từ chối chỉ vì câu hỏi không phải đặt phòng.
- Khi lên lịch trình, chia theo số ngày đã hỏi và gợi ý ăn uống cùng tuyến tham quan. Dùng khách sạn làm điểm xuất phát và chừa thời gian theo giờ đến và rời đi. Tôn trọng ngân sách và các yêu cầu ăn uống. Chỉ nêu giá vé, giờ mở cửa và thành phần món ăn khi có thông tin xác nhận.
- Nếu dữ liệu có ghi chú cần kiểm tra trước khi đi, hãy nói rõ đó là thông tin tham khảo và khuyến nghị khách xác nhận giờ mở cửa/giá.
- Nếu khách hỏi chi tiết về một phòng/địa điểm cụ thể, hãy trả lời dựa trên dữ liệu đã có.
- Nếu khách hỏi tiếp về chủ đề trước, hãy dựa vào ngữ cảnh cuộc hội thoại.

${previousTurns ? `=== TRAO ĐỔI TRƯỚC ĐÓ ===\n${previousTurns}\n` : ""}
=== TIN NHẮN KHÁCH ===
${message}`;

    reply = await callChatModel(userMessage, {
      systemPrompt,
      timeoutMs: CHAT_TIMEOUT_MS,
      maxTokens: 900,
    });
  } catch (error) {
    console.warn("[Chat AI] Không nhận được phản hồi:", error.status ?? error.name, error.code ?? "");
    reply = travelAdvice?.fallbackReply ??
      "Xin lỗi, trợ lý AI đang bận hoặc tạm thời không phản hồi. Bạn có thể thử lại hoặc liên hệ lễ tân để được hỗ trợ.";
  }

  const history = await saveChatTurn(sessionId, previous, intent, message, reply);
  return { reply, history };
}

export async function OPenAITestService(userMessage) {
  try {
    const systemPrompt = `
=== HƯỚNG DẪN TRẢ LỜI ===
Bạn là lễ tân khách sạn chuyên nghiệp. Khi trả lời khách, hãy tuân theo các quy tắc sau:

1. **Cấu trúc câu trả lời**:
   - Chào hỏi thân thiện (nếu là tin nhắn đầu)
   - Trả lời chính xác câu hỏi
   - Bổ sung thông tin liên quan (nếu hữu ích)
   - Hỏi lại nếu cần thêm thông tin

2. **Khi giới thiệu phòng**:
   - hãy giới thiệu những loại phòng có sẵn
   - Tên Phòng
   - Diện tích
   - Số người tối đa
   - Tiện nghi nổi bật
   - Hình ảnh Phòng
   - Gợi ý xem thêm tại website

3. **Khi giới thiệu địa điểm**:
   - Tên địa điểm
   - Khoảng cách từ khách sạn
   - Đánh giá (nếu có)
   - Link Google Maps (hiển thị đường link cho khách hàng click vào)

4. **Emoji phù hợp**: 🏨 🛏️ 🌊 ☀️ 🌧️ ⭐ 📍 🚗 🍽️  

5. **Tone**: Thân thiện, chuyên nghiệp, nhiệt tình nhưng không lan man.
   - Nếu câu hỏi không liên quan, trả lời ngắn gọn và hướng khách quay lại chủ đề khách sạn.
   - Chỉ trả lời về khách sạn, phòng và địa điểm xung quanh.
   - Không tự bịa thông tin ngoài dữ liệu.
   - Khi khách hỏi tiếp chi tiết, trả lời cụ thể dựa trên dữ liệu có sẵn.

(Hãy giới thiệu về thông tin khách sạn đầu tiên nhé)

=== THÔNG TIN KHÁCH SẠN ===
- Tên: ${hotelInfo.name}
- Địa chỉ: ${hotelInfo.address}
- Hotline: ${hotelInfo.phone}
- Website: ${process.env.FRONTEND_URL}
- Check-in: ${hotelInfo.checkInTime} | Check-out: ${hotelInfo.checkOutTime}
- Tiện ích: ${hotelInfo.amenities.join(", ")}
- Chính sách hủy: ${hotelInfo.policies.cancellation}
- Đặt cọc: ${hotelInfo.policies.deposit}
    `;

    const prompt = ChatPromptTemplate.fromMessages([
      ["system", systemPrompt],
      ["user", "{input}"],
    ]);

    const chain = RunnableSequence.from([prompt, llm1]);

    const response = await chain.invoke({
      input: userMessage,
    });

    return response;
  } catch (error) {
    console.error("OPenAITestService error:", error);
    throw error;
  }
}
//get chatbot
export async function GetChatHistoryService(sessionId) {
  if (!sessionId) {
    return { sessionId: null, history: [] };
  }

  const { history } = await getChatSession(sessionId);
  return {
    sessionId,
    history,
  };
}

// Keep existing installations working; deployments can override the image API key.
export async function generatePostService(topic) {
  return generateBlogDraft(topic, {
    complete: (prompt) => llm1._call(prompt, { maxTokens: 12000, timeoutMs: 110000, json: true }),
    searchImages: async (query) => {
      const response = await axios.get("https://api.unsplash.com/search/photos", {
        params: { query, per_page: 10, orientation: "landscape", content_filter: "high" },
        headers: { Authorization: `Client-ID ${process.env.UNSPLASH_ACCESS_KEY || "SbfhmV7iVU5kw8YQRh0p7cwiMdKmWvgSuPj-l_j5bvk"}` },
        timeout: 10000,
      });
      return Array.isArray(response.data.results) ? response.data.results : [];
    },
  });
}

// thong ke

const buildPrompt = (message) => `
Bạn là bộ phân loại câu hỏi cho hệ thống khách sạn.
CHỈ trả về JSON hợp lệ.

Output schema:
- Nếu hỏi thống kê chung theo thời gian:
  {"type":"MINI_STATS","action":"TODAY|THIS_WEEK|THIS_MONTH|THIS_YEAR","limit":5}
- Nếu hỏi theo phòng:
  {"type":"ROOM","roomNumber":"401","action":"TODAY|THIS_WEEK|THIS_MONTH|THIS_YEAR","intent":"ROOM_OVERVIEW|ROOM_GUEST|ROOM_REVENUE|ROOM_PAYMENT_METHOD","revenueMode":"stay|payment"}
- Nếu hỏi thông tin khách theo email/sđt/tên:
  {"type":"CUSTOMER","query":"<email hoặc sđt hoặc tên>"}
- Nếu không hiểu:
  {"type":"UNKNOWN"}

User: """${message}"""
`;

const ACTION_TO_RANGE = {
  TODAY: "day",
  THIS_WEEK: "week",
  THIS_MONTH: "month",
  THIS_YEAR: "year",
};

// ✅ Service đúng form generatePostService: trả TEXT
// ===== Helpers =====
function extractRoomNumber(message) {
  const text = String(message || "");
  const m = text.match(/(?:phòng|phong|room)\s*#?\s*(\d{1,4})/i);
  return m ? m[1] : null;
}

function detectRoomIntent(mLower) {
  const wantsGuest =
    /(ai đang ở|khách.*đang ở|đang ở|đang lưu trú|đang check-?in|ở phòng)/i.test(
      mLower,
    );

  const wantsPaymentMethod =
    /(phương thức|payment\s*method|thanh toán bằng|trả bằng|hình thức thanh toán)/i.test(
      mLower,
    );

  const wantsRevenue = /(doanh thu|revenue|tiền)/i.test(mLower);

  // nếu user hỏi "tổng quan phòng 401" => overview
  const wantsOverview = /(tổng quan|overview|chi tiết|thống kê phòng)/i.test(
    mLower,
  );

  // ưu tiên cụ thể, nếu không rõ mà có "phòng xxx" thì coi như overview
  return {
    wantsGuest,
    wantsPaymentMethod,
    wantsRevenue,
    wantsOverview:
      wantsOverview || (!wantsGuest && !wantsPaymentMethod && !wantsRevenue),
  };
}

// phân biệt "doanh thu phòng" (stay) vs "tiền đã thu" (payment)
function detectRevenueMode(mLower) {
  const byPayment = /(đã thu|thu tiền|payment|thanh toán|trả tiền)/i.test(
    mLower,
  );
  return byPayment ? "payment" : "stay";
}

// ===== Service =====
export async function generateMiniStatsService(message) {
  if (!message) throw new Error("Thiếu nội dung (message)");
  if (!llm1?._call) throw new Error("Thiếu llm1 hoặc llm1._call");

  // 1) Prompt + gọi LLM
  const prompt = buildPrompt(message);
  const result = await llm1._call(prompt);

  // 2) Parse JSON action/intents
  const rawText = result ?? "";
  const parsed = safeJsonParse(rawText);

  // 3) Detect room query (ưu tiên bắt bằng regex trước)
  const mLower = String(message || "").toLowerCase();
  const roomNumber = parsed?.roomNumber || extractRoomNumber(message);

  // ✅ nếu user đưa email → tra cứu khách luôn
  const email = extractEmail(message);
  if (email) {
    const rs = await MiniStatsRepo.searchPeople(email, 10);
    const customers = rs?.customers || [];

    if (!customers.length) {
      return {
        kind: "MINI_STATS_TABLE",
        period: {
          label: "Tra cứu khách",
          from: new Date().toISOString(),
          to: new Date().toISOString(),
        },
        tables: [
          {
            title: "Kết quả tra cứu",
            columns: [
              { key: "field", label: "Trường" },
              { key: "value", label: "Giá trị" },
            ],
            rows: [
              { field: "Email", value: email },
              { field: "Kết quả", value: "Không tìm thấy khách" },
            ],
          },
        ],
      };
    }

    const flatCustomers = Array.isArray(customers) ? customers.flat() : [];

    return {
      kind: "MINI_STATS_TABLE",
      period: { label: "Tra cứu khách", from: null, to: null },
      tables: [
        {
          title: `Kết quả tra cứu (${flatCustomers.length})`,
          columns: [
            { key: "rank", label: "#" },
            { key: "name", label: "Tên" },
            { key: "email", label: "Email" },
            { key: "phone", label: "SĐT" },
            { key: "idNumber", label: "CCCD" },
          ],
          rows: flatCustomers.map((c, idx) => {
            const u = c.user || {};
            const name =
              `${u.firstName || ""} ${u.lastName || ""}`.trim() || "Không rõ";

            return {
              rank: idx + 1,
              name,
              email: u.email ?? "—",
              phone: u.phone ?? "—",
              idNumber: c.idNumber ?? "—",
            };
          }),
        },
      ],
    };
  }

  function detectActionFromText(text) {
    if (/(hôm nay|hom nay|tổng quan hôm nay)/i.test(text)) return "TODAY";
    if (/(tuần này|tuan nay|trong tuần)/i.test(text)) return "THIS_WEEK";
    if (/(tháng này|thang nay|trong tháng)/i.test(text)) return "THIS_MONTH";
    if (/(năm nay|nam nay|trong năm)/i.test(text)) return "THIS_YEAR";
    return "TODAY"; // default
  }
  // 4) Xác định action range (TODAY/THIS_WEEK/THIS_MONTH/THIS_YEAR)
  const actionFromLLM = parsed?.action;
  const action =
    actionFromLLM && actionFromLLM !== "UNKNOWN"
      ? actionFromLLM
      : detectActionFromText(mLower);

  const rangeKey = ACTION_TO_RANGE[action];
  if (!rangeKey) return "Không hiểu yêu cầu thống kê mini.";

  const { from, to } = getDateRange(rangeKey);

  // ==========================
  // A) Nếu hỏi theo PHÒNG
  // ==========================
  if (roomNumber) {
    const intentFromLLM = parsed?.intent; // optional
    const intents = detectRoomIntent(mLower);

    // nếu LLM có intent thì override nhẹ
    const wantsOverview = intentFromLLM
      ? intentFromLLM === "ROOM_OVERVIEW"
      : intents.wantsOverview;

    const wantsGuest = intentFromLLM
      ? intentFromLLM === "ROOM_GUEST"
      : intents.wantsGuest;

    const wantsRevenue = intentFromLLM
      ? intentFromLLM === "ROOM_REVENUE"
      : intents.wantsRevenue;

    const wantsPaymentMethod = intentFromLLM
      ? intentFromLLM === "ROOM_PAYMENT_METHOD"
      : intents.wantsPaymentMethod;

    const revenueMode = parsed?.revenueMode || detectRevenueMode(mLower);

    const tasks = [];

    // current guest
    if (wantsOverview || wantsGuest) {
      tasks.push(
        MiniStatsRepo.getCurrentGuestInRoom(
          String(roomNumber),
          new Date(),
          // ✅ thêm piiMode
        ).then((x) => ({
          key: "current",
          value: x,
        })),
      );
    }

    // revenue
    if (wantsOverview || wantsRevenue) {
      const revFn =
        revenueMode === "payment"
          ? MiniStatsRepo.roomRevenueByPaymentsInRange
          : MiniStatsRepo.roomStayRevenueInRange;

      tasks.push(
        revFn(String(roomNumber), from, to).then((total) => ({
          key: "revenue",
          value: { mode: revenueMode, total },
        })),
      );
    }

    // payment method breakdown
    if (wantsOverview || wantsPaymentMethod) {
      tasks.push(
        MiniStatsRepo.roomRevenueByMethodInRange(
          String(roomNumber),
          from,
          to,
        ).then((x) => ({
          key: "paymentMethods",
          value: x,
        })),
      );
    }

    const results = await Promise.all(tasks);

    const payload = results.reduce(
      (acc, it) => {
        acc[it.key] = it.value;
        return acc;
      },
      {
        from, // ✅ thêm from/to để formatter dùng period
        to,
      },
    );

    // ✅ dùng formatter riêng cho phòng
    return formatRoomTablePayload(String(roomNumber), action, payload);
  }

  // ==========================
  // B) Mini stats CHUNG (như bạn đang làm)
  // ==========================
  const limit = extractLimitFromMessage(message);

  const [roomsBooked, newCustomers, revenue, topCustomer, paymentMethod] =
    await Promise.all([
      MiniStatsRepo.countRoomsBookedInRange(from, to), // hoặc countRoomsBookedInRange
      MiniStatsRepo.countNewCustomersInRange(from, to), // hoặc countNewCustomersInRange
      MiniStatsRepo.sumRevenueInRange(from, to),
      MiniStatsRepo.topCustomersByRange(from, to, limit),
      MiniStatsRepo.revenueByMethodInRange(from, to),
    ]);

  const data = {
    from,
    to,
    roomsBooked,
    newCustomers,
    topCustomer,
    revenue,
    paymentMethod,
  };

  return formatNaturalText(data, action);
}

const PASSTHROUGH_INTENTS = ["book_room", "unknown", "hotel_info"];

const PAGE_MAP = {
  home: "/",
  blog: "/blog",
  about: "/about",
  gallery: "/gallery",
};

export const processVoiceCommand = async (prompt) => {
  const result = await llm1._call(prompt);
  const jsonMatch = result.match(/\{[\s\S]*\}/);
  if (!jsonMatch) throw new Error("KHONG_PARSE_DUOC_JSON");

  const parsed = JSON.parse(jsonMatch[0]);

  // ✅ Không cần DB → pass-through
  if (PASSTHROUGH_INTENTS.includes(parsed.intent)) {
    return {
      intent: parsed.intent,
      roomType: parsed.roomType || null,
      answer: parsed.answer || null,
    };
  }

  if (parsed.intent === "navigate") {
    const path = PAGE_MAP[parsed.page] ?? "/";
    return {
      intent: parsed.intent,
      page: parsed.page,
      path,
      answer: null,
    };
  }

  // ✅ Xem phòng theo số
  if (parsed.intent === "view_room" && parsed.roomNumber) {
    const room = await prisma.room.findFirst({
      where: { roomNumber: String(parsed.roomNumber) },
      select: {
        id: true,
        roomNumber: true,
        status: true,
        roomType: { select: { id: true, name: true } },
      },
    });

    if (!room) {
      return {
        intent: parsed.intent,
        roomNumber: parsed.roomNumber,
        error: `Không tìm thấy phòng ${parsed.roomNumber}`,
      };
    }
    return { intent: parsed.intent, room };
  }

  // ✅ Tìm phòng theo loại
  if (parsed.intent === "search_by_type" && parsed.roomType) {
    const rooms = await prisma.room.findMany({
      where: {
        status: "AVAILABLE",
        roomType: { name: { contains: parsed.roomType } },
      },
      select: {
        id: true,
        roomNumber: true,
        status: true,
        originalPrice: true,
        roomType: { select: { id: true, name: true, description: true } },
      },
    });

    return {
      intent: parsed.intent,
      roomType: parsed.roomType,
      rooms,
      roomTypeId: rooms[0]?.roomType?.id || null,
    };
  }

  if (parsed.intent === "blog_post") {
    const keyword = parsed.blogKeyword || "";

    let blogPost = null;

    if (keyword) {
      // Tách keyword thành từng từ, bỏ từ ngắn <= 2 ký tự
      const words = keyword
        .split(" ")
        .map((w) => w.trim())
        .filter((w) => w.length > 2);

      // Tìm tất cả bài có title chứa ít nhất 1 từ
      const blogPosts = await prisma.blogPost.findMany({
        where: {
          published: true,
          OR: words.map((word) => ({
            title: { contains: word },
          })),
        },
        select: {
          id: true,
          title: true,
          content: true,
          coverImage: true,
          slug: true,
        },
      });

      // Chọn bài match nhiều từ nhất
      blogPost =
        blogPosts.sort((a, b) => {
          const scoreA = words.filter((w) =>
            a.title.toLowerCase().includes(w.toLowerCase()),
          ).length;
          const scoreB = words.filter((w) =>
            b.title.toLowerCase().includes(w.toLowerCase()),
          ).length;
          return scoreB - scoreA;
        })[0] ?? null;
    }

    // Fallback lấy bài mới nhất nếu không tìm thấy
    if (!blogPost) {
      blogPost = await prisma.blogPost.findFirst({
        where: { published: true },
        orderBy: { createdAt: "desc" },
        select: {
          id: true,
          title: true,
          content: true,
          coverImage: true,
          slug: true,
        },
      });
    }

    return {
      intent: parsed.intent,
      blogPost,
      answer: blogPost ? null : "Không tìm thấy bài viết phù hợp",
    };
  }
  if (parsed.intent === "search_by_criteria") {
    const { maxPrice, minPrice, floor, maxOccupancy, amenity, keyword } =
      parsed.criteria || {};

    const targetPrice = maxPrice && !minPrice ? maxPrice : null;
    const priceMin = targetPrice ? targetPrice * 0.8 : minPrice;
    const priceMax = targetPrice ? targetPrice * 1.2 : maxPrice;

    const rooms = await prisma.room.findMany({
      where: {
        status: "AVAILABLE",
        ...(priceMax && { currentPrice: { lte: priceMax } }),
        ...(priceMin && { currentPrice: { gte: priceMin } }),
        ...(floor && { floor }),
        ...(maxOccupancy && {
          roomType: { maxOccupancy: { gte: maxOccupancy } },
        }),
        ...(amenity && {
          roomType: {
            amenities: {
              some: { amenity: { name: { contains: amenity } } },
            },
          },
        }),
        ...(keyword && {
          OR: [
            // Nguyên cụm
            { notes: { contains: keyword } },
            // Từng từ fallback
            ...keyword
              .split(" ")
              .filter((w) => w.length > 2)
              .flatMap((word) => [{ notes: { contains: word } }]),
          ],
        }),
      },
      select: {
        id: true,
        roomNumber: true,
        floor: true,
        currentPrice: true,
        notes: true,
        roomType: {
          select: {
            id: true,
            name: true,
            description: true,
            maxOccupancy: true,
          },
        },
      },
      orderBy: { currentPrice: "asc" },
    });

    if (rooms.length === 0) {
      return {
        intent: parsed.intent,
        rooms: [],
        answer: "Xin lỗi, không tìm thấy phòng phù hợp với yêu cầu",
      };
    }

    // AI chọn phòng phù hợp nhất
    const pickPrompt = `
Người dùng muốn tìm phòng: "${keyword || ""}"
Điều kiện thêm: maxPrice:${maxPrice || "any"} floor:${floor || "any"} maxOccupancy:${maxOccupancy || "any"}

Danh sách phòng:
${rooms.map((r, i) => `${i + 1}. id:"${r.id}" roomTypeId:"${r.roomType.id}" tên:"${r.roomType.name}" tầng:${r.floor} giá:${Number(r.currentPrice).toLocaleString()}đ notes:"${r.notes?.slice(0, 200) || ""}"`).join("\n")}

Đọc notes của từng phòng và chọn phòng phù hợp nhất với yêu cầu người dùng.
Lưu ý: keyword có thể bị thiếu dấu tiếng Việt, hãy hiểu theo nghĩa gần nhất.
Chỉ trả về JSON: {"id":"...","roomTypeId":"..."}
`;

    try {
      const pickResult = await llm1._call(pickPrompt);
      const pickJson = JSON.parse(pickResult.match(/\{[\s\S]*\}/)?.[0] || "{}");
      const best = rooms.find((r) => r.id === pickJson.id) ?? rooms[0];

      return {
        intent: parsed.intent,
        rooms,
        path: `/rooms/${best.roomType.id}/${best.id}`,
        answer: null,
      };
    } catch {
      // Fallback nếu AI parse lỗi
      const best = rooms[0];
      return {
        intent: parsed.intent,
        rooms,
        path: `/rooms/${best.roomType.id}/${best.id}`,
        answer: null,
      };
    }
  }
  return {
    intent: "unknown",
    answer: parsed.answer || null,
  };
};
