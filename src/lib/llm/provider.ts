export type GenerateTextOptions = {
  maxTokens?: number;
  temperature?: number;
};

export interface LlmProvider {
  generateText(prompt: string, options?: GenerateTextOptions): Promise<string>;
}
