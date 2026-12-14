import { useTranslate } from "ra-core";
import { useMemo } from "react";

import type { BusinessTypeDefinition, PackTerms } from "./businessTypes";

/**
 * Translated texts of a business type (label, tagline, terms…),
 * falling back to the English text in its definition.
 */
export const usePackText = () => {
  const translate = useTranslate();
  return useMemo(
    () => ({
      label: (type: BusinessTypeDefinition) =>
        translate(`crm.packs.${type.id}.label`, { _: type.label }),
      tagline: (type: BusinessTypeDefinition) =>
        translate(`crm.packs.${type.id}.tagline`, { _: type.tagline }),
      description: (type: BusinessTypeDefinition) =>
        translate(`crm.packs.${type.id}.description`, { _: type.description }),
      highlights: (type: BusinessTypeDefinition) =>
        type.highlights.map((highlight, index) =>
          translate(`crm.packs.${type.id}.highlights.${index}`, {
            _: highlight,
          }),
        ),
      term: (type: BusinessTypeDefinition, key: keyof PackTerms) =>
        translate(`crm.packs.${type.id}.terms.${key}`, {
          _: type.terms[key],
        }),
      stage: (stage: { value: string; label: string }) =>
        translate(`crm.packs.stages.${stage.value}`, { _: stage.label }),
    }),
    [translate],
  );
};
