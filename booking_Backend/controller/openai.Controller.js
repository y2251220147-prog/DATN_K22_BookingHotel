import { getGoogleTTS } from "../services/face.Service.js";
import { isPersistentChatSession } from "../repositories/chatSession.repo.js";
import {
  generateMiniStatsService,
  generatePostService,
  GetChatHistoryService,
  OpenAIService,
  OPenAITestService,
  processVoiceCommand,
} from "../services/openai.service.js";

const MAX_CHAT_MESSAGE_LENGTH = 2000;
const MAX_ACTIVE_CHATS = 16;
const activeSessions = new Set();
let activeChatCount = 0;

export async function chatController(req, res) {
  try {
    const { message = "", sessionId } = req.body ?? {};
    if (typeof message !== "string" || message.length > MAX_CHAT_MESSAGE_LENGTH) {
      return res.status(400).json({
        success: false,
        message: "Tin nhắn phải là văn bản và không được dài quá 2000 ký tự.",
      });
    }

    // Trình duyệt đang chạy bản cũ vẫn có thể hỏi, nhưng không dùng mã tài khoản để đọc lịch sử.
    const chatId = isPersistentChatSession(sessionId) ? sessionId : null;
    const question = message.trim();
    if (!question) {
      const result = await GetChatHistoryService(chatId);
      return res.status(200).json(result);
    }

    if (activeChatCount >= MAX_ACTIVE_CHATS || (chatId && activeSessions.has(chatId))) {
      return res.status(429).json({
        success: false,
        message: "Trợ lý đang xử lý tin nhắn. Bạn thử lại sau giây lát nhé.",
      });
    }

    activeChatCount++;
    if (chatId) activeSessions.add(chatId);
    try {
      const result = await OpenAIService(question, chatId);
      return res.status(200).json({ success: true, ...result });
    } finally {
      activeChatCount--;
      if (chatId) activeSessions.delete(chatId);
    }
  } catch (error) {
    console.error("[Chat AI] Lỗi xử lý yêu cầu:", error?.name ?? "Error");
    return res.status(500).json({
      success: false,
      message: "Đã có lỗi xảy ra, vui lòng thử lại",
    });
  }
}

export async function chatTestController(req, res) {
  try {
    const { message } = req.body;

    const result = await OPenAITestService(message);

    return res.status(200).json({
      success: true,
      result,
    });
  } catch (error) {
    console.error("Error in chatController:", error);
    return res.status(500).json({
      success: false,
      message: "Đã có lỗi xảy ra, vui lòng thử lại",
    });
  }
}

export async function generatePost(req, res) {
  const { topic } = req.body;

  try {
    if (typeof topic !== "string" || !topic.trim() || topic.length > 5000) {
      return res
        .status(400)
        .json({ success: false, message: "Chủ đề phải có từ 1 đến 5000 ký tự." });
    }

    const result = await generatePostService(topic);
    console.log(result);

    res.json({ success: true, data: result });
  } catch (error) {
    console.error("❌ Lỗi generatePost:", error);
    res
      .status(500)
      .json({ success: false, message: "Lỗi server", error: error.message });
  }
}

// thong ke

export async function generateMiniStats(req, res) {
  const { message } = req.body;

  try {
    if (!message) {
      return res
        .status(400)
        .json({ success: false, message: "Thiếu nội dung (message)" });
    }

    const text = await generateMiniStatsService(message);

    return res.json({
      success: true,
      data: { text }, // chatbot lấy data.text để hiển thị
    });
  } catch (error) {
    console.error("❌ Lỗi generateMiniStats:", error);
    return res.status(500).json({
      success: false,
      message: "Lỗi server",
      error: error.message,
    });
  }
}

export async function parseVoiceCommand(req, res) {
  try {
    const { prompt } = req.body;
    if (!prompt) {
      return res.status(400).json({ message: "Thiếu prompt từ giọng nói" });
    }

    const data = await processVoiceCommand(prompt);

    // Xử lý mã trạng thái dựa trên dữ liệu service trả về
    if (data.error) {
      return res.status(404).json(data);
    }

    return res.json(data);
  } catch (error) {
    console.error("Voice Controller Error:", error);

    // Phân loại lỗi để trả về status code phù hợp
    if (error.message === "KHONG_PARSE_DUOC_JSON") {
      return res.status(422).json({ message: "AI không hiểu được lệnh này" });
    }

    return res.status(500).json({ message: "Lỗi hệ thống xử lý giọng nói" });
  }
}
export const streamTTS = async (req, res) => {
  try {
    const { text } = req.query;
    if (!text)
      return res.status(400).json({ message: "Thiếu nội dung văn bản" });

    const audioBuffer = await getGoogleTTS(text);

    res.setHeader("Content-Type", "audio/mpeg");
    res.setHeader("Cache-Control", "public, max-age=3600");
    res.send(audioBuffer);
  } catch (error) {
    console.error("TTS Controller Error:", error);
    res.status(500).json({ message: "Không thể tạo giọng nói" });
  }
};
