export type Locale = "en" | "zh" | "zhHant" | "es" | "jp" | "de" | "th";

export type Theme = "light" | "dark" | "system";

export const miniMaxReasoningEfforts = ["low", "medium", "high", "xhigh", "max"] as const;
export type MiniMaxReasoningEffort = (typeof miniMaxReasoningEfforts)[number];

export const isMiniMaxReasoningEffort = (value: unknown): value is MiniMaxReasoningEffort =>
  miniMaxReasoningEfforts.some((effort) => effort === value);

export interface OpenAIApiConfig {
  key: string;
  endpoint: string;
  model: string;
  miniMaxReasoningEffort?: MiniMaxReasoningEffort;
}

export interface Setting {
  locale: Locale;
  theme: Theme;
  openAIApiConfig: OpenAIApiConfig;
}
