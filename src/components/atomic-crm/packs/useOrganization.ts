import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useDataProvider, useTranslate } from "ra-core";
import { useMemo } from "react";

import type { CrmDataProvider } from "../providers/types";
import type { Organization } from "../types";
import { getBusinessType, type BusinessTypeDefinition } from "./businessTypes";

export const ORGANIZATION_QUERY_KEY = ["organization"];

/**
 * The business (organization) the signed-in user works in.
 */
export const useOrganization = () => {
  const dataProvider = useDataProvider<CrmDataProvider>();
  return useQuery<Organization | null>({
    queryKey: ORGANIZATION_QUERY_KEY,
    queryFn: () => dataProvider.getOrganization(),
    staleTime: 1000 * 60 * 5,
    retry: false,
  });
};

export const useUpdateOrganization = () => {
  const dataProvider = useDataProvider<CrmDataProvider>();
  const queryClient = useQueryClient();
  return useMutation({
    mutationKey: ["organization", "update"],
    mutationFn: (data: Partial<Omit<Organization, "id" | "created_at">>) =>
      dataProvider.updateOrganization(data),
    onSuccess: (organization) => {
      queryClient.setQueryData(ORGANIZATION_QUERY_KEY, organization);
    },
  });
};

/**
 * The definition of the current business type: its labels, extra pages,
 * and default pipeline. Falls back to the general CRM while loading.
 */
export const useBusinessType = (): BusinessTypeDefinition => {
  const { data } = useOrganization();
  return getBusinessType(data?.business_type);
};

/**
 * Labels that follow the business type, e.g. "Guests" for a restaurant.
 */
export const useBusinessTerms = () => {
  const businessType = useBusinessType();
  const translate = useTranslate();
  return useMemo(() => {
    const t = (key: string, fallback: string) =>
      translate(`crm.packs.${businessType.id}.terms.${key}`, {
        _: fallback,
      });
    return {
      contacts: t("contacts", businessType.terms.contacts),
      contact: t("contact", businessType.terms.contact),
      deals: t("deals", businessType.terms.deals),
      deal: t("deal", businessType.terms.deal),
    };
  }, [businessType, translate]);
};
