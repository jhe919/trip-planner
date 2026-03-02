import { GoogleGenAI } from "@google/genai";
import type { GenerateTextOptions, LlmProvider } from "./provider";

export class GeminiProvider implements LlmProvider {
  private readonly client: GoogleGenAI;

  constructor(private readonly apiKey: string, private readonly model: string) {
    this.client = new GoogleGenAI({ apiKey });
  }

  async generateText(prompt: string, options?: GenerateTextOptions): Promise<string> {
    const response = await this.client.models.generateContent({
      model: this.model,
      contents: prompt,
      generationConfig: {
        temperature: options?.temperature ?? 0.4,
        maxOutputTokens: options?.maxTokens ?? 400,
      },
    });

    return response.text ?? "";
  }
}
