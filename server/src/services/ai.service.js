// undici: Node's built-in fetch gives up after 5 minutes, too short for video jobs
import { Agent, fetch } from "undici";
import { getAiConfig } from "../config/ai.js";
import { httpError } from "../utils/http-error.js";

const dispatcher = new Agent({ headersTimeout: 0, bodyTimeout: 0 });

async function aiRequest(path, payload, { method = "POST", timeout = 120_000 } = {}) {
  const { baseUrl, apiKey } = getAiConfig();

  let response;

  try {
    response = await fetch(`${baseUrl}${path}`, {
      method,
      dispatcher,
      headers: {
        "Content-Type": "application/json",
        "x-internal-api-key": apiKey,
      },
      body: payload ? JSON.stringify(payload) : undefined,
      signal: AbortSignal.timeout(timeout),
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
    return aiRequest("/api/v1/youtube/process", payload, { timeout: 3 * 60 * 60_000 });
  },

  processPdf(payload) {
    return aiRequest("/api/v1/pdf/process", payload, { timeout: 30 * 60_000 });
  },

  studyChat(payload) {
    return aiRequest("/api/v1/study/chat", payload);
  },

  deleteAsset(assetId) {
    return aiRequest(`/api/v1/assets/${assetId}`, null, { method: "DELETE" });
  },

  assetChat(payload) {
    return aiRequest("/api/v1/assets/chat", payload);
  },
};