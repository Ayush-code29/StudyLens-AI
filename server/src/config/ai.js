
import {
  env,
  assertAiServiceConfigured
} from "./env.js";

export function getAiConfig() {
  assertAiServiceConfigured();

  return {
    baseUrl: env.AI_SERVICE_URL.replace(/\/+$/, ""),
    apiKey: env.AI_SERVICE_API_KEY
  };
}
