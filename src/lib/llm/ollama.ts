import type { GenerateTextOptions, LlmProvider } from "./provider";

type OllamaGenerateResponse = {
  response: string;
};

export class OllamaProvider implements LlmProvider {
  constructor(
    private readonly baseUrl: string,
    private readonly model: string
  ) {}

  async generateText(prompt: string, options?: GenerateTextOptions): Promise<string> {
    const response = await fetch(`${this.baseUrl}/api/generate`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        model: this.model,
        prompt,
        stream: false,
        options: {
          temperature: options?.temperature ?? 0.4,
          num_predict: options?.maxTokens ?? 400,
        },
      }),
    });

    if (!response.ok) {
      throw new Error("Ollama request failed");
    }

    const data = (await response.json()) as OllamaGenerateResponse;
    return data.response.trim();
  }
}
