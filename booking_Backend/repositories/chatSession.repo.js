import { AIMessage, HumanMessage } from "@langchain/core/messages";
import { withRedis } from "./redisClient.js";

const SESSION_TTL_SECONDS = 600;
const MAX_MESSAGES = 16;
const MAX_MEMORY_SESSIONS = 300;
const MAX_REPLY_LENGTH = 6000;
const memory = new Map();
const SESSION_PREFIX = "dauhotel:chat:v2:";

export function isPersistentChatSession(sessionId) {
  return typeof sessionId === "string" && /^[a-f0-9]{32}$/.test(sessionId);
}

function remember(sessionId, state) {
  memory.delete(sessionId);
  memory.set(sessionId, { state, expiresAt: Date.now() + SESSION_TTL_SECONDS * 1000 });
  if (memory.size > MAX_MEMORY_SESSIONS) memory.delete(memory.keys().next().value);
}

export async function getChatSession(sessionId) {
  const emptyState = { intent: null, history: [] };
  if (!isPersistentChatSession(sessionId)) return emptyState;

  let saved = memory.get(sessionId);
  if (saved?.expiresAt <= Date.now()) {
    memory.delete(sessionId);
    saved = undefined;
  }

  // Phiên đã xử lý trên tiến trình này có bản mới nhất trong bộ nhớ.
  if (saved) return saved.state;

  const value = await withRedis((redis) => redis.get(SESSION_PREFIX + sessionId));
  if (typeof value !== "string") return emptyState;

  try {
    const state = JSON.parse(value);
    if (Array.isArray(state?.history)) {
      return {
        intent: typeof state.intent === "string" ? state.intent : null,
        history: state.history
          .filter((item) => Array.isArray(item?.id) && typeof item.kwargs?.content === "string")
          .slice(-MAX_MESSAGES),
      };
    }
  } catch {
    // Lịch sử hỏng không được phép chặn việc trả lời.
  }
  return emptyState;
}

export async function saveChatTurn(sessionId, previous, intent, message, reply) {
  const state = {
    intent,
    history: [
      ...previous.history,
      new HumanMessage(message).toJSON(),
      new AIMessage(reply.slice(0, MAX_REPLY_LENGTH)).toJSON(),
    ].slice(-MAX_MESSAGES),
  };
  if (!isPersistentChatSession(sessionId)) return state.history;

  remember(sessionId, state);
  await withRedis((redis) =>
    redis.set(SESSION_PREFIX + sessionId, JSON.stringify(state), { ex: SESSION_TTL_SECONDS }),
  );

  return state.history;
}
