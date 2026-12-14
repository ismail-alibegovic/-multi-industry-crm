import { useMemo } from "react";
import { useStore, useTranslate } from "ra-core";

import { businessTypeList } from "../packs/businessTypes";

import type { DealStage, LabeledValue, NoteStatus } from "../types";
import { defaultConfiguration } from "./defaultConfiguration";

export const CONFIGURATION_STORE_KEY = "app.configuration";

export interface ConfigurationContextValue {
  companySectors: LabeledValue[];
  currency: string;
  dealCategories: LabeledValue[];
  dealPipelineStatuses: string[];
  dealStages: DealStage[];
  noteStatuses: NoteStatus[];
  taskTypes: LabeledValue[];
  title: string;
  darkModeLogo: string;
  lightModeLogo: string;
}

/** English labels the business packs ship with, by stage or category value */
const packStageLabels = new Map<string, Set<string>>();
const packCategoryLabels = new Map<string, Set<string>>();
for (const type of businessTypeList) {
  for (const stage of type.dealStages) {
    packStageLabels.set(
      stage.value,
      (packStageLabels.get(stage.value) ?? new Set()).add(stage.label),
    );
  }
  for (const category of type.dealCategories) {
    packCategoryLabels.set(
      category.value,
      (packCategoryLabels.get(category.value) ?? new Set()).add(category.label),
    );
  }
}

export const useConfigurationContext = () => {
  const translate = useTranslate();
  const [config] = useStore<ConfigurationContextValue>(
    CONFIGURATION_STORE_KEY,
    defaultConfiguration,
  );
  // Merge with defaults so that missing fields in stored config
  // fall back to default values (e.g. when new settings are added).
  // Labels still as a pack shipped them follow the app's language;
  // labels the user typed are kept as they are.
  return useMemo(() => {
    const merged = { ...defaultConfiguration, ...config };
    return {
      ...merged,
      dealStages: merged.dealStages.map((stage) =>
        packStageLabels.get(stage.value)?.has(stage.label)
          ? {
              ...stage,
              label: translate(`crm.packs.stages.${stage.value}`, {
                _: stage.label,
              }),
            }
          : stage,
      ),
      dealCategories: merged.dealCategories.map((category) =>
        packCategoryLabels.get(category.value)?.has(category.label)
          ? {
              ...category,
              label: translate(`crm.packs.categories.${category.value}`, {
                _: category.label,
              }),
            }
          : category,
      ),
    };
  }, [config, translate]);
};

export const useConfigurationUpdater = () => {
  const [, setConfig] = useStore<ConfigurationContextValue>(
    CONFIGURATION_STORE_KEY,
  );
  return setConfig;
};
