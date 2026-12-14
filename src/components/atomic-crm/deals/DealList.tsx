import type { ReactNode } from "react";
import type { InputProps } from "ra-core";
import {
  useCanAccess,
  useGetIdentity,
  useListContext,
  useTranslate,
} from "ra-core";
import { matchPath, useLocation } from "react-router";
import { AutocompleteArrayInput } from "@/components/admin/autocomplete-array-input";
import { AutocompleteInput } from "@/components/admin/autocomplete-input";
import { CreateButton } from "@/components/admin/create-button";
import { ExportButton } from "@/components/admin/export-button";
import { List } from "@/components/admin/list";
import { ReferenceInput } from "@/components/admin/reference-input";
import { FilterButton } from "@/components/admin/filter-form";
import { SearchInput } from "@/components/admin/search-input";

import { DataImportButton } from "../dataImport/DataImportButton";
import { useBusinessTerms, useBusinessType } from "../packs/useOrganization";
import { useConfigurationContext } from "../root/ConfigurationContext";
import { TopToolbar } from "../layout/TopToolbar";
import { AccountManagerInput } from "../sales/AccountManagerInput";
import { DealArchivedList } from "./DealArchivedList";
import { DealCreate } from "./DealCreate";
import { DealEdit } from "./DealEdit";
import { DealEmpty } from "./DealEmpty";
import { DealListContent } from "./DealListContent";
import { DealShow } from "./DealShow";
import { ResponsivePage } from "../layout/ResponsivePage";
import { OnlyMineInput } from "./OnlyMineInput";

const DealList = () => {
  const { identity } = useGetIdentity();
  const { dealCategories } = useConfigurationContext();
  const translate = useTranslate();
  const { showCompanies, id: businessTypeId } = useBusinessType();
  const isSales = businessTypeId === "general";
  const terms = useBusinessTerms();
  const { canAccess: canAccessSalesList, isPending } = useCanAccess({
    resource: "sales",
    action: "list",
  });

  if (!identity) return null;

  const dealFilters = [
    <SearchInput source="q" alwaysOn />,
    ...(showCompanies
      ? [
          <ReferenceInput source="company_id" reference="companies">
            <AutocompleteInput
              label={false}
              placeholder={translate("resources.deals.fields.company_id")}
            />
          </ReferenceInput>,
        ]
      : []),
    <WrapperField
      source="categories@ov"
      label="resources.deals.fields.categories"
    >
      <AutocompleteArrayInput
        source="categories@ov"
        label={false}
        placeholder={translate("resources.deals.fields.categories")}
        // deals having any of the selected categories
        parse={(values: string[]) =>
          values?.length
            ? `{${values.map((value) => `"${value}"`).join(",")}}`
            : undefined
        }
        format={(value?: string) => value?.match(/[^{}",]+/g) ?? []}
        choices={dealCategories}
        optionText="label"
        optionValue="value"
      />
    </WrapperField>,
    ...(isPending || !isSales
      ? []
      : [
          canAccessSalesList ? (
            <AccountManagerInput source="sales_id" alwaysOn />
          ) : (
            <OnlyMineInput source="sales_id" alwaysOn />
          ),
        ]),
  ];

  return (
    <ResponsivePage title={terms.deals}>
      <List
        perPage={100}
        filter={{ "archived_at@is": null }}
        title={false}
        sort={{ field: "index", order: "DESC" }}
        filters={dealFilters}
        actions={<DealActions />}
        pagination={null}
      >
        <DealLayout />
      </List>
    </ResponsivePage>
  );
};

const DealLayout = () => {
  const location = useLocation();
  const matchCreate = matchPath("/deals/create", location.pathname);
  const matchShow = matchPath("/deals/:id/show", location.pathname);
  const matchEdit = matchPath("/deals/:id", location.pathname);

  const { data, isPending, filterValues } = useListContext();
  const hasFilters = filterValues && Object.keys(filterValues).length > 0;

  if (isPending) return null;
  if (!data?.length && !hasFilters)
    return (
      <>
        <DealEmpty>
          <DealShow open={!!matchShow} id={matchShow?.params.id} />
          <DealArchivedList />
        </DealEmpty>
      </>
    );

  return (
    <div className="w-full">
      <DealListContent />
      <DealArchivedList />
      <DealCreate open={!!matchCreate} />
      <DealEdit open={!!matchEdit && !matchCreate} id={matchEdit?.params.id} />
      <DealShow open={!!matchShow} id={matchShow?.params.id} />
    </div>
  );
};

const DealActions = () => {
  const translate = useTranslate();
  const terms = useBusinessTerms();
  const businessType = useBusinessType();
  const createLabel = translate("crm.packs.new_person", {
    name: terms.deal.toLowerCase(),
    _: "New %{name}",
  });
  if (businessType.id !== "general") {
    return (
      <div className="flex w-full flex-col gap-3 pt-2 md:flex-row md:items-end md:justify-between">
        <h1 className="hidden font-display text-[40px] leading-tight font-medium tracking-tight md:block">
          {terms.deals}
        </h1>
        <TopToolbar className="flex-none">
          <FilterButton />
          <CreateButton label={createLabel} />
        </TopToolbar>
      </div>
    );
  }
  return (
    <TopToolbar>
      <FilterButton />
      <DataImportButton resource="deals" />
      <ExportButton />
      <CreateButton label={createLabel} />
    </TopToolbar>
  );
};

/**
 *
 * Used so that label of filters can be inferred for the select display,
 * but not be displayed when showing the input.
 */
const WrapperField = ({ children }: InputProps & { children: ReactNode }) =>
  children;

export default DealList;
