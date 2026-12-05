import { LLM } from "@langchain/core/language_models/llms";

const MODEL_NAME = process.env.AI_MODEL || "gemini-2.5-flash";
const API_BASE_URL = (process.env.AI_BASE_URL || "https://api1.shupremium.com/v1").replace(/\/+$/, "");

export class ModelAi extends LLM {
  constructor(fields = {}) {
    super(fields);
    this.apiKey = process.env.API_KEY_AI;
  }
  //GPT-4o mini
  //GPT-5.3 mini
  //grok-4.1-fast
  //gpt-5.4-mini-2026-03-17
  _llmType() {
    return MODEL_NAME;
  }

  async _call(prompt, options = {}) {
    const url = `${API_BASE_URL}/chat/completions`;
    try {
      const response = await fetch(url, {
        method: "POST",
        signal: AbortSignal.timeout(options.timeoutMs || 60000),
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${this.apiKey}`,
        },
        body: JSON.stringify({
          model: MODEL_NAME,
          ...(options.maxTokens ? { max_tokens: options.maxTokens } : {}),
          ...(options.json ? { response_format: { type: "json_object" } } : {}),
          messages: [
            ...(options.systemPrompt ? [{ role: "system", content: options.systemPrompt }] : []),
            { role: "user", content: prompt },
          ],
        }),
      });

      if (!response.ok) {
        const errText = await response.text();
        if (options.logErrors === false) {
          let code;
          try {
            const providerCode = JSON.parse(errText)?.error?.code;
            if (typeof providerCode === "string" && /^[a-z][a-z0-9_]{0,39}$/i.test(providerCode)) {
              code = providerCode;
            }
          } catch {
            // Chỉ ghi mã HTTP nếu nhà cung cấp không trả JSON hợp lệ.
          }
          const error = new Error("Nhà cung cấp AI trả lỗi.");
          error.status = response.status;
          error.code = code;
          throw error;
        }
        throw new Error(`API error: ${errText}`);
      }

      const data = await response.json();

      if (data.choices?.[0]?.finish_reason === "length") {
        throw new Error("Bài viết vượt giới hạn phản hồi của AI. Vui lòng thử lại với chủ đề cụ thể hơn.");
      }
      const content = data.choices?.[0]?.message?.content;
      if (typeof content !== "string" || !content.trim()) throw new Error("AI không trả về nội dung.");
      return content;
    } catch (error) {
      if (options.logErrors !== false) console.error("Error:", error);
      throw error;
    }
  }
}
