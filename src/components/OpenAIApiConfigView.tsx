import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useDebounce } from "react-use";
import { useSettingStore } from "@/store";
import { OpenAIApiConfig } from "@/types";
import { allowSelfOpenAIKey, DEFAULT_MODEL_NAME, getModel, hasFeature } from "@/utils";
import Radio from "./kit/Radio";
import TextField from "./kit/TextField";
import Tooltip from "./kit/Tooltip";

const OpenAIApiConfigView = () => {
  const { t } = useTranslation();
  const settingStore = useSettingStore();
  const [openAIApiConfig, setOpenAIApiConfig] = useState(settingStore.setting.openAIApiConfig);
  const [maskKey, setMaskKey] = useState(true);

  const models = [
    {
      id: "gpt-5.6-terra",
      title: `GPT-5.6 Terra`,
      cost: 5,
      disabled: false,
      tooltip: "",
    },
    {
      id: "gpt-5.6-sol",
      title: `GPT-5.6 Sol`,
      cost: 20,
      disabled: false,
      tooltip: "",
    },
    {
      id: "gpt-4o",
      title: `GPT-4o`,
      cost: 10,
      disabled: false,
      tooltip: "",
    },
    {
      id: "deepseek-chat",
      title: `Deepseek Chat`,
      cost: 1,
      disabled: false,
      tooltip: "",
    },
    {
      id: "MiniMax-M3.1-Flash",
      title: `MiniMax M3.1 Flash`,
      cost: 1,
      disabled: false,
      tooltip: "",
    },
    {
      id: "MiniMax-M3",
      title: `MiniMax M3`,
      cost: 1,
      disabled: false,
      tooltip: "",
    },
  ];

  const [customModel, setCustomModel] = useState(() => {
    const modelName = getModel(openAIApiConfig.model).name;
    return models.some((model) => model.id === modelName) ? "" : modelName;
  });

  const maskedKey = (str: string) => {
    if (str.length < 7) {
      return str;
    }
    const firstThree = str.slice(0, 3);
    const lastFour = str.slice(-4);
    const middle = ".".repeat(str.length - 7);
    return `${firstThree}${middle}${lastFour}`;
  };

  useDebounce(
    () => {
      settingStore.setOpenAIApiConfig(openAIApiConfig);
    },
    300,
    [openAIApiConfig]
  );

  const handleSetOpenAIApiConfig = (config: Partial<OpenAIApiConfig>) => {
    setOpenAIApiConfig({
      ...openAIApiConfig,
      ...config,
    });
    setMaskKey(false);
  };

  const handleCustomModelChange = (value: string) => {
    setCustomModel(value);
    handleSetOpenAIApiConfig({ model: value.trim() || DEFAULT_MODEL_NAME });
  };

  const modelRadio = (model: any) => {
    return (
      <div key={model.id} className="flex items-center">
        <Radio
          value={model.id}
          disabled={model.disabled}
          checked={getModel(openAIApiConfig.model).name === model.id}
          onChange={(value) => {
            setCustomModel("");
            handleSetOpenAIApiConfig({ model: value });
          }}
        />
        <label htmlFor={model.id} className="ml-3 block text-sm font-medium leading-6 text-gray-900">
          {model.title} {hasFeature("quota") ? `(${t("setting.openai-api-configuration.quota-per-ask", { count: model.cost })})` : ""}
        </label>
      </div>
    );
  };

  return (
    <>
      <div className="w-full border border-gray-200 dark:border-zinc-700 p-4 rounded-lg">
        <div>
          <label className="text-base font-semibold ">{t("setting.openai-api-configuration.model")}</label>
          {allowSelfOpenAIKey() && <p className="text-sm text-gray-500">{t("setting.openai-api-configuration.model-description")}</p>}
          <fieldset className="mt-4">
            <div className="space-y-4 sm:flex sm:items-center sm:space-x-10 sm:space-y-0">
              {models.map((model) =>
                model.disabled ? (
                  <Tooltip key={model.id} title={model.tooltip} side="top">
                    {modelRadio(model)}
                  </Tooltip>
                ) : (
                  modelRadio(model)
                )
              )}
            </div>
          </fieldset>
        </div>
        {allowSelfOpenAIKey() && (
          <>
            <div className="flex flex-col mt-4">
              <label className="text-base font-semibold">{t("setting.openai-api-configuration.custom-model")}</label>
              <p className="text-sm text-gray-500">{t("setting.openai-api-configuration.custom-model-description")}</p>
              <TextField className="mt-4" placeholder="Model ID" value={customModel} onChange={handleCustomModelChange} />
            </div>
            <div className="flex flex-col mt-4">
              <label className="text-base font-semibold">OpenAI API Key</label>
              <p className="text-sm text-gray-500">{t("setting.openai-api-configuration.key-description")}</p>
              <TextField
                className="mt-4"
                placeholder="OpenAI API Key"
                value={maskKey ? maskedKey(openAIApiConfig.key) : openAIApiConfig.key}
                onChange={(value) => handleSetOpenAIApiConfig({ key: value })}
              />
            </div>
            <div className="flex flex-col mt-4">
              <label className="text-base font-semibold">OpenAI API Endpoint</label>
              <div className="flex">
                <p className="text-sm text-gray-500">{t("setting.openai-api-configuration.endpoint-description")}</p>
                <a
                  href="https://platform.openai.com/account/api-keys"
                  target="_blank"
                  className="text-sm text-indigo-600 hover:text-indigo-900"
                >
                  {t("setting.openai-api-configuration.find-my-key")}
                </a>
              </div>
              <TextField
                className="mt-4"
                placeholder="API Endpoint"
                value={openAIApiConfig.endpoint}
                onChange={(value) => handleSetOpenAIApiConfig({ endpoint: value })}
              />
            </div>
          </>
        )}
      </div>
    </>
  );
};

export default OpenAIApiConfigView;
