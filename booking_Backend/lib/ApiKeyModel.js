import "dotenv/config";
import { LLM } from "@langchain/core/language_models/llms";

const DEFAULT_MODEL = "gemini-2.5-flash";
const DEFAULT_API_BASE_URL = "https://api1.shupremium.com/v1";
// Chừa thời gian tra dữ liệu và lưu lịch sử trước khi khung chat hết hạn sau 55 giây.
const CHAT_TIMEOUT_MS = 48_000;
const BACKUP_TIME_MS = 9_000;
const CONFIG_ERROR_CODES = new Set([
  "invalid_api_key", "model_not_found", "invalid_model", "unsupported_model",
  "model_not_supported", "insufficient_quota",
]);
const CONTENT_ERROR_CODES = new Set([
  "content_filter", "content_policy_violation", "safety_violation", "output_too_long",
]);
const cooldowns = new Map();

class AiRequestError extends Error {
  constructor(message, { code, status } = {}) {
    super(message);
    this.name = "AiRequestError";
    this.code = code;
    this.status = status;
  }
}

function readProfile(label, model, baseUrl, apiKey) {
  const config = [model, baseUrl, apiKey].map((value) => value?.trim() || "");
  if (config.every((value) => !value)) return null;

  const [modelName, base, token] = config;
  try {
    if (!modelName || !/^https?:\/\//i.test(base) || base.includes("\\") || !token || /\s/.test(token)) {
      throw new Error();
    }
    const url = new URL(base);
    if (url.username || url.password || url.search || url.hash) throw new Error();
    return {
      label,
      model: modelName,
      url: `${url.href.replace(/\/+$/, "")}/chat/completions`,
      token,
    };
  } catch {
    console.warn(`[Chat AI] Bỏ qua bộ ${label} vì cấu hình thiếu hoặc không hợp lệ.`);
    return null;
  }
}

const primary = process.env.API_KEY_AI?.trim()
  ? readProfile(
      "chính",
      process.env.AI_MODEL?.trim() || DEFAULT_MODEL,
      process.env.AI_BASE_URL?.trim() || DEFAULT_API_BASE_URL,
      process.env.API_KEY_AI,
    )
  : null;
const profiles = [
  primary,
  readProfile(
    "dự phòng 1",
    process.env.AI_FALLBACK_MODEL,
    process.env.AI_FALLBACK_BASE_URL,
    process.env.AI_FALLBACK_API_KEY,
  ),
  readProfile(
    "dự phòng 2",
    process.env.AI_FALLBACK_2_MODEL,
    process.env.AI_FALLBACK_2_BASE_URL,
    process.env.AI_FALLBACK_2_API_KEY,
  ),
].filter(Boolean);

async function requestCompletion(profile, prompt, options) {
  const response = await fetch(profile.url, {
    method: "POST",
    signal: AbortSignal.timeout(options.timeoutMs ?? 60_000),
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${profile.token}`,
    },
    body: JSON.stringify({
      model: profile.model,
      ...(options.maxTokens ? { max_tokens: options.maxTokens } : {}),
      ...(options.json ? { response_format: { type: "json_object" } } : {}),
      messages: [
        ...(options.systemPrompt ? [{ role: "system", content: options.systemPrompt }] : []),
        { role: "user", content: prompt },
      ],
    }),
  });

  if (!response.ok) {
    const body = await response.json().catch(() => null);
    const providerCode = body?.error?.code;
    // Không đưa nguyên văn phản hồi của nhà cung cấp vào log.
    const normalizedCode = typeof providerCode === "string" ? providerCode.toLowerCase() : "";
    const code = CONFIG_ERROR_CODES.has(normalizedCode) || CONTENT_ERROR_CODES.has(normalizedCode)
      ? normalizedCode
      : undefined;
    throw new AiRequestError(`Nhà cung cấp AI trả lỗi HTTP ${response.status}.`, {
      status: response.status,
      code,
    });
  }

  const data = await response.json();
  const choice = data?.choices?.[0];
  if (choice?.finish_reason === "content_filter" || choice?.message?.refusal) {
    throw new AiRequestError("Nhà cung cấp từ chối nội dung.", { code: "content_filter" });
  }
  if (choice?.finish_reason === "length") {
    throw new AiRequestError("Nội dung AI vượt giới hạn độ dài.", { code: "output_too_long" });
  }
  const content = choice?.message?.content;
  if (typeof content !== "string" || !content.trim()) {
    throw new AiRequestError("AI không trả về nội dung.", { code: "empty_response" });
  }
  return content;
}

function getCooldown(error) {
  if (CONTENT_ERROR_CODES.has(error.code)) return 0;
  if ([401, 402, 403, 404].includes(error.status) || CONFIG_ERROR_CODES.has(error.code)) {
    return 60_000;
  }
  if ([408, 429].includes(error.status) || error.status >= 500 ||
      ["TimeoutError", "TypeError", "SyntaxError"].includes(error.name) || error.code === "empty_response") {
    return 15_000;
  }
  return 0;
}

export async function callChatModel(prompt, options = {}) {
  const candidates = profiles.filter(({ label }) => (cooldowns.get(label) ?? 0) <= Date.now());
  if (candidates.length === 0) {
    throw new AiRequestError("Không có bộ AI sẵn sàng.", { code: "no_available_profile" });
  }

  const deadline = performance.now() + (options.timeoutMs ?? CHAT_TIMEOUT_MS);
  let lastError;
  for (const [index, profile] of candidates.entries()) {
    if ((cooldowns.get(profile.label) ?? 0) > Date.now()) continue;

    const remaining = Math.floor(deadline - performance.now());
    if (remaining < 1) break;
    const backups = candidates.length - index - 1;
    const reserve = Math.min(BACKUP_TIME_MS, Math.floor(remaining / (backups + 1)));
    try {
      return await requestCompletion(profile, prompt, {
        ...options,
        timeoutMs: remaining - backups * reserve,
      });
    } catch (error) {
      const cooldown = getCooldown(error);
      if (!cooldown && error.code !== "output_too_long") throw error;
      if (cooldown) cooldowns.set(profile.label, Date.now() + cooldown);
      console.warn(`[Chat AI] Bộ ${profile.label} lỗi:`, error.status ?? error.name, error.code ?? "");
      lastError = error;
    }
  }

  throw lastError ?? new AiRequestError("Hết thời gian gọi AI hoặc các bộ đang tạm nghỉ.", {
    code: "no_available_profile",
  });
}

export class ModelAi extends LLM {
  constructor(fields = {}) {
    super(fields);
  }

  _llmType() {
    return primary?.model ?? DEFAULT_MODEL;
  }

  async _call(prompt, options = {}) {
    if (!primary) {
      throw new AiRequestError("Chưa cấu hình bộ AI chính.", { code: "no_primary_profile" });
    }
    return requestCompletion(primary, prompt, options);
  }
}
