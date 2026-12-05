"use client";
import MarkDown from "@/hook/MarkDown";
import { useChatDragStore } from "@/hook/useChatDragStore";
import { useChatSession } from "@/hook/useChatSession";
import axiosInstance from "@/lib/axios";
import { PaperAirplaneIcon } from "@heroicons/react/24/outline";
import { Maximize, X } from "lucide-react";
import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import toast from "react-hot-toast";

interface ChatMessage {
  lc: number;
  type: string;
  id: string[];
  kwargs: { content: string };
}

function normalizeChatHistory(value: unknown): ChatMessage[] {
  if (!Array.isArray(value)) return [];

  return value.filter(
    (message): message is ChatMessage =>
      !!message &&
      typeof message === "object" &&
      Array.isArray((message as ChatMessage).id) &&
      !!(message as ChatMessage).kwargs &&
      typeof (message as ChatMessage).kwargs.content === "string",
  );
}

// ── Gợi ý nhanh ───────────────────────────────────────────────────────────────
const SUGGESTIONS = [
  {
    icon: "🛏️",
    label: "Phòng còn trống",
    prompt: "Cho tôi xem danh sách phòng còn trống hiện tại",
  },
  {
    icon: "💰",
    label: "Bảng giá phòng",
    prompt: "Bảng giá các loại phòng tại khách sạn là bao nhiêu?",
  },
  {
    icon: "🏊",
    label: "Tiện ích khách sạn",
    prompt: "Khách sạn có những tiện ích gì?",
  },
  {
    icon: "📅",
    label: "Hướng dẫn đặt phòng",
    prompt: "Tôi muốn đặt phòng, hướng dẫn tôi các bước",
  },
  {
    icon: "🕐",
    label: "Giờ check-in/out",
    prompt: "Giờ nhận phòng và trả phòng là mấy giờ?",
  },
  {
    icon: "❌",
    label: "Chính sách hủy phòng",
    prompt: "Chính sách hủy phòng như thế nào?",
  },
];

export default function ChatBoxAL() {
  const sessionId = useChatSession();
  return sessionId ? <ChatBox key={sessionId} sessionId={sessionId} /> : null;
}

function ChatBox({ sessionId }: { sessionId: string }) {
  const [history, setHistory] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [isOpen, setIsOpen] = useState(false);
  const [expand, setExpand] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const historyRequest = useRef<AbortController | null>(null);
  const sendRequest = useRef<AbortController | null>(null);
  const { setDraggedRoom, draggedRoom } = useChatDragStore();

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [history]);

  useEffect(() => {
    if (!isOpen || sendRequest.current) return;
    const request = new AbortController();
    historyRequest.current = request;
    axiosInstance
      .post("/api/chatai/", { sessionId, message: "" }, {
        signal: request.signal,
        timeout: 4000,
      })
      .then((res) => {
        if (!request.signal.aborted && Array.isArray(res.data?.history)) {
          setHistory(normalizeChatHistory(res.data.history));
        }
      })
      .catch(() => {
        if (!request.signal.aborted) toast.error("Chưa tải được lịch sử. Bạn vẫn có thể gửi câu hỏi.");
      });
    return () => request.abort();
  }, [isOpen, sessionId]);

  useEffect(() => () => sendRequest.current?.abort(), []);

  // ── Gửi tin nhắn ─────────────────────────────────────────────────────────
  async function sendMessage(text?: string) {
    const msg = (text ?? input).trim();
    if (!msg || sendRequest.current) return;

    historyRequest.current?.abort();
    const request = new AbortController();
    sendRequest.current = request;

    setInput("");
    setIsLoading(true);

    const optimistic: ChatMessage = {
      lc: Date.now(),
      type: "constructor",
      id: ["langchain_core", "messages", "HumanMessage"],
      kwargs: { content: msg },
    };
    setHistory((prev) => [...normalizeChatHistory(prev), optimistic]);

    try {
      const res = await axiosInstance.post("/api/chatai/", {
        message: msg,
        sessionId,
      }, {
        signal: request.signal,
        timeout: 55_000,
      });
      if (request.signal.aborted) return;
      if (!Array.isArray(res.data?.history)) throw new Error("Phản hồi không hợp lệ.");
      setHistory(normalizeChatHistory(res.data.history));
    } catch (error) {
      if (request.signal.aborted) return;
      setHistory((prev) =>
        normalizeChatHistory(prev).filter((m) => m.lc !== optimistic.lc),
      );
      setInput((current) => current || msg);
      const status = (error as { response?: { status?: number } }).response?.status;
      toast.error(status === 429
        ? "Trợ lý đang bận. Bạn thử lại sau giây lát nhé."
        : "Chưa gửi được tin nhắn. Bạn có thể bấm gửi lại.");
    } finally {
      if (sendRequest.current === request) sendRequest.current = null;
      if (!request.signal.aborted) setIsLoading(false);
    }
  }

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  // ── Drop handler ─────────────────────────────────────────────────────────
  const handleDrop = () => {
    if (!draggedRoom) return;
    setIsOpen(true);
    setInput((prev) =>
      prev
        ? `${prev}\n- ${draggedRoom.name}`
        : `Khách quan tâm phòng:\n- ${draggedRoom.name}`,
    );
    setDraggedRoom(null);
  };

  return (
    <>
      {/* ── FAB ────────────────────────────────────────────────────────────── */}
      {!isOpen && (
        <div
          className="group fixed bottom-14 right-5 z-50 w-full"
          onDragOver={(e) => e.preventDefault()}
          onDrop={handleDrop}
        >
          <div
            className="fixed rounded-full bg-linear-to-r animate-bounce-light from-blue-500 to-blue-600
              text-white p-1 w-fit cursor-pointer bottom-7 lg:bottom-14 right-5"
            onClick={() => setIsOpen(true)}

          >
            <Image
              src="/image/iSeeMascoticenter.gif"
              alt="chatbot"
              width={50}
              height={50}
              unoptimized
              className="object-contain rounded-full"
            />
          </div>

        </div>
      )}

      {/* ── Chat window ──────────────────────────────────────────────────────── */}
      {isOpen && (
        <div
          onDragOver={(e) => e.preventDefault()}
          onDrop={handleDrop}
          className={`fixed flex flex-col bg-white rounded-xl shadow-lg overflow-hidden z-40
            md:mb-6 md:mr-14 h-[calc(100vh-8rem)] w-[calc(100vw-2rem)]
            ${expand ? "max-w-6xl" : "max-w-lg"} bottom-20 right-4`}
        >
          {/* Header */}
          <div
            className="bg-linear-to-r from-blue-500 to-blue-600 px-4 py-2 text-white
            flex justify-between items-center"
          >
            <div>
              <h2 className="text-xl font-semibold">Trợ Lý AI</h2>
              <p className="text-sm opacity-80">Tôi có thể giúp gì cho bạn?</p>
            </div>
            <div className="flex items-center gap-4">
              <Maximize
                onClick={() => setExpand(!expand)}
                className="hidden md:block cursor-pointer hover:scale-110 transition-transform"
              />
              <button
                onClick={() => setIsOpen(false)}
                className="p-1 rounded-full hover:bg-blue-400 transition-colors"
              >
                <X className="w-7 h-7 text-red-400 hover:text-red-500" />
              </button>
            </div>
          </div>

          {/* Messages */}
          <div className="flex-1 px-2 md:px-4 py-3 overflow-y-auto bg-gray-50 flex flex-col">
            {history?.length === 0 ? (
              /* ── Empty state + suggestions ─────────────────────────────── */
              <div className="flex flex-col items-center justify-center h-full gap-6 px-3">
                <div className="text-center">
                  <Image
                    src="/image/iSeeMascoticenter.gif"
                    alt="bot"
                    width={64}
                    height={64}
                    unoptimized
                    className="rounded-full mx-auto mb-3"
                  />
                  <p className="font-semibold text-gray-700 text-base">
                    Xin chào! Tôi là lễ tân AI
                  </p>
                  <p className="text-sm text-gray-400 mt-1">
                    Chọn gợi ý hoặc nhập câu hỏi bên dưới
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-2 w-full">
                  {SUGGESTIONS.map((s) => (
                    <button
                      key={s.label}
                      onClick={() => sendMessage(s.prompt)}
                      className="flex items-center gap-2 bg-white border border-gray-200
                        hover:border-blue-300 hover:bg-blue-50 rounded-xl px-3 py-2.5
                        text-left text-sm text-gray-700 transition-all duration-150
                        hover:shadow-sm active:scale-[0.98]"
                    >
                      <span className="text-base shrink-0">{s.icon}</span>
                      <span className="leading-tight">{s.label}</span>
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              /* ── Messages list ──────────────────────────────────────────── */
              <>
                {history?.map((m, i) => {
                  const isUser = m.id.includes("HumanMessage");
                  const isAssistant = m.id.includes("AIMessage");
                  const text = m.kwargs?.content || "";
                  return (
                    <div
                      key={i}
                      className={`mb-4 flex items-end ${isUser ? "justify-end" : "justify-start"}`}
                    >
                      {isAssistant && (
                        <div className="mr-1 p-1 rounded-full bg-blue-500 shrink-0">
                          <Image
                            src="/image/chatbot-chat.avif"
                            alt="bot"
                            width={50}
                            height={50}
                            className="w-8 h-8 object-contain rounded-full"
                          />
                        </div>
                      )}
                      <div
                        className={`max-w-[85%] rounded-lg px-3 py-1
                        ${isUser
                            ? "bg-blue-500 text-white rounded-br-none text-end"
                            : "bg-white border border-gray-100 text-gray-800 rounded-bl-none shadow-sm"
                          }`}
                      >
                        <MarkDown>{text}</MarkDown>
                      </div>
                      {isUser && (
                        <div className="ml-1 p-1 rounded-full bg-blue-500 shrink-0">
                          <Image
                            src="/image/anhdaidien.jpg"
                            alt="user"
                            width={50}
                            height={50}
                            className="w-8 h-8 object-contain rounded-full"
                          />
                        </div>
                      )}
                    </div>
                  );
                })}

                {/* Quick suggestions nhỏ sau khi đã có lịch sử */}
                {!isLoading && (
                  <div className="flex flex-wrap gap-2 mt-1 mb-3">
                    {SUGGESTIONS.slice(0, 4).map((s) => (
                      <button
                        key={s.label}
                        onClick={() => sendMessage(s.prompt)}
                        className="flex items-center gap-1.5 bg-white border border-gray-200
                          hover:border-blue-300 hover:bg-blue-50 rounded-full px-3 py-1.5
                          text-xs text-gray-600 transition-all duration-150"
                      >
                        <span>{s.icon}</span>
                        {s.label}
                      </button>
                    ))}
                  </div>
                )}
              </>
            )}

            {/* Loading dots */}
            {isLoading && (
              <div className="flex justify-start mb-4">
                <div className="mr-1 p-1 rounded-full bg-blue-500 shrink-0">
                  <Image
                    src="/image/chatbot-chat.avif"
                    alt="bot"
                    width={50}
                    height={50}
                    className="w-8 h-8 object-contain rounded-full"
                  />
                </div>
                <div className="bg-gray-200 rounded-lg rounded-bl-none p-3">
                  <div className="flex space-x-1.5">
                    {[0, 100, 200].map((d) => (
                      <div
                        key={d}
                        className="w-2 h-2 rounded-full bg-gray-500 animate-bounce"
                        style={{ animationDelay: `${d}ms` }}
                      />
                    ))}
                  </div>
                </div>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>

          {/* Input */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendMessage();
            }}
            className="border-t p-3 bg-white"
          >
            <div className="flex gap-2">
              <input
                className="flex-1 border border-gray-300 rounded-full px-4 py-2 text-sm
                  focus:outline-none focus:ring-2 focus:ring-blue-500"
                value={input}
                maxLength={2000}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="Nhập câu hỏi của bạn..."
                disabled={isLoading}
              />
              <button
                type="submit"
                className="bg-blue-500 hover:bg-blue-600 text-white rounded-full p-2 w-9 h-9
                  flex items-center justify-center transition-colors disabled:opacity-40"
                disabled={!input.trim() || isLoading}
              >
                <PaperAirplaneIcon className="w-4 h-4" />
              </button>
            </div>
          </form>
        </div>
      )}
    </>
  );
}
