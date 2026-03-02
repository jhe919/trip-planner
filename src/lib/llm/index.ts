import type { LlmProvider } from "./provider";
import { OllamaProvider } from "./ollama";
import { GeminiProvider } from "./gemini";

export const getLlmProvider = (): LlmProvider | null => {
  const provider = process.env.LLM_PROVIDER;

  if (provider === "ollama") {
    const baseUrl = process.env.OLLAMA_BASE_URL ?? "http://localhost:11434";
    const model = process.env.OLLAMA_MODEL ?? "llama3.1";
    return new OllamaProvider(baseUrl, model);
  }

  if (provider === "gemini") {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) return null;
    const model = process.env.GEMINI_MODEL ?? "gemini-2.5-flash";
    return new GeminiProvider(apiKey, model);
  }

  return null;
};
