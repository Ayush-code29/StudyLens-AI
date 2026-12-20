import { getAiConfig } from "../config/ai.js";
import { httpError } from "../utils/http-error.js";

async function aiRequest(path, payload) {
  const { baseUrl, apiKey } = getAiConfig();

  let response;

  try {
    response = await fetch(`${baseUrl}${path}`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-internal-api-key": apiKey,
      },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(120_000),
    });
  } catch (error) {
    throw httpError(
      503,
      error.name === "TimeoutError"
        ? "AI service timed out."
        : "AI service is currently unavailable."
    );
  }

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw httpError(
      response.status >= 500 ? 502 : response.status,
      data.message || data.detail || "AI processing failed."
    );
  }

  return data;
}

export const aiService = {
  processYoutube(payload) {
    return aiRequest("/api/v1/youtube/process", payload);
  },

  processPdf(payload) {
    return aiRequest("/api/v1/pdf/process", payload);
  },

  studyChat(payload) {
    return aiRequest("/api/v1/study/chat", payload);
  },

  assetChat(payload) {
    return aiRequest("/api/v1/assets/chat", payload);
  },
};