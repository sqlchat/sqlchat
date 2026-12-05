const gpt35turbo = {
  name: "gpt-3.5-turbo",
  temperature: 0,
  frequency_penalty: 0.0,
  presence_penalty: 0.0,
  max_token: 4000,
  cost_per_call: 1,
};

const gpt4 = {
  name: "gpt-4",
  temperature: 0,
  frequency_penalty: 0.0,
  presence_penalty: 0.0,
  max_token: 8000,
  cost_per_call: 60,
};

const gpt4turbo = {
  name: "gpt-4-turbo",
  temperature: 0,
  frequency_penalty: 0.0,
  presence_penalty: 0.0,
  max_token: 4000,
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

const minimaxM4 = { ...minimaxM3, name: "MiniMax-M4" };

export const models = [gpt35turbo, gpt4, gpt4turbo, gpt4ho, deepseekChat, minimaxM4, minimaxM31Flash, minimaxM3];

export const getModel = (name: string) => {
  if (!name) {
    return gpt35turbo;
  }

  for (const model of models) {
    if (model.name === name) {
      return model;
    }
  }

  // Keep explicitly selected saved/custom/legacy model IDs intact at the request boundary.
  return {
    ...gpt35turbo,
    name,
  };
};
