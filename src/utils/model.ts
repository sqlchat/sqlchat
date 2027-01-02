export const DEFAULT_MODEL_NAME = "gpt-5.6-terra";

// Retired OpenAI models saved in persisted user settings are mapped to their active replacements.
export const LEGACY_MODEL_ALIASES: Record<string, string> = {
  "gpt-3.5-turbo": "gpt-5.6-terra",
  "gpt-4": "gpt-5.6-sol",
  "gpt-4-turbo": "gpt-5.6-sol",
};

const gpt56Terra = {
  name: "gpt-5.6-terra",
  temperature: 0,
  frequency_penalty: 0.0,
  presence_penalty: 0.0,
  max_token: 4000,
  cost_per_call: 5,
};

const gpt56Sol = {
  name: "gpt-5.6-sol",
  temperature: 0,
  frequency_penalty: 0.0,
  presence_penalty: 0.0,
  max_token: 8000,
  cost_per_call: 20,
};

const gpt4ho = {
  name: "gpt-4o",
  temperature: 0,
  frequency_penalty: 0.0,
  presence_penalty: 0.0,
  max_token: 4000,
  cost_per_call: 10,
};

const deepseekChat = {
  name: "deepseek-chat",
  temperature: 0,
  frequency_penalty: 0.0,
  presence_penalty: 0.0,
  max_token: 12000,
  cost_per_call: 1,
};

const minimaxM31Flash = {
  name: "MiniMax-M3.1-Flash",
  temperature: 0.01,
  frequency_penalty: 0.0,
  presence_penalty: 0.0,
  max_token: 1000000,
  cost_per_call: 1,
};

const minimaxM3 = {
  name: "MiniMax-M3",
  temperature: 0.01,
  frequency_penalty: 0.0,
  presence_penalty: 0.0,
  max_token: 1000000,
  cost_per_call: 1,
};

export const models = [gpt56Terra, gpt56Sol, gpt4ho, deepseekChat, minimaxM31Flash, minimaxM3];

export const resolveModelName = (name: string) => {
  if (!name) {
    return DEFAULT_MODEL_NAME;
  }

  return LEGACY_MODEL_ALIASES[name] || name;
};

export const getModel = (name: string) => {
  const resolvedName = resolveModelName(name);

  for (const model of models) {
    if (model.name === resolvedName) {
      return model;
    }
  }

  // Keep explicitly selected saved/custom model IDs intact at the request boundary.
  return {
    ...gpt56Terra,
    name: resolvedName,
  };
};
