import { Draggable } from "@hello-pangea/dnd";
import { format } from "date-fns";
import { useRedirect, RecordContextProvider } from "ra-core";
import { ReferenceField } from "@/components/admin/reference-field";
import { NumberField } from "@/components/admin/number-field";
import { Card, CardContent } from "@/components/ui/card";

import { CompanyAvatar } from "../companies/CompanyAvatar";
import { useBusinessType } from "../packs/useOrganization";
import { useConfigurationContext } from "../root/ConfigurationContext";
import { useDateFnsLocale } from "../misc/useDateFnsLocale";
import type { Deal } from "../types";
import { formatDealCategories } from "./dealUtils";

export const DealCard = ({ deal, index }: { deal: Deal; index: number }) => {
  if (!deal) return null;

  return (
    <Draggable draggableId={String(deal.id)} index={index}>
      {(provided, snapshot) => (
        <DealCardContent provided={provided} snapshot={snapshot} deal={deal} />
      )}
    </Draggable>
  );
};

export const DealCardContent = ({
  provided,
  snapshot,
  deal,
}: {
  provided?: any;
  snapshot?: any;
  deal: Deal;
}) => {
  const { dealCategories, currency } = useConfigurationContext();
  const dateFnsLocale = useDateFnsLocale();
  const { showCompanies } = useBusinessType();
  const redirect = useRedirect();
  const handleClick = () => {
    redirect(`/deals/${deal.id}/show`, undefined, undefined, undefined, {
      _scrollToTop: false,
    });
  };

  return (
    <div
      className="cursor-pointer"
      {...provided?.draggableProps}
      {...provided?.dragHandleProps}
      ref={provided?.innerRef}
      onClick={handleClick}
    >
      <RecordContextProvider value={deal}>
        <Card
          className={`py-3 transition-all duration-200 ${
            snapshot?.isDragging
              ? "opacity-90 transform rotate-1 shadow-lg"
              : "shadow-sm hover:shadow-md"
          }`}
        >
          <CardContent className="px-3 flex flex-col">
            <div className="flex-1 flex">
              <p className="flex-1 text-sm font-medium mb-2">
                {showCompanies ? (
                  <>
                    <ReferenceField
                      source="company_id"
                      reference="companies"
                      link={false}
                    />
                    {deal.company_id != null && " - "}
                  </>
                ) : null}
                {deal.name}
              </p>
              {showCompanies ? (
                <ReferenceField
                  source="company_id"
                  reference="companies"
                  link={false}
                >
                  <CompanyAvatar width={20} height={20} />
                </ReferenceField>
              ) : null}
            </div>
            <p className="text-xs text-muted-foreground">
              <NumberField
                source="amount"
                options={{
                  notation: "compact",
                  style: "currency",
                  currency,
                  currencyDisplay: "narrowSymbol",
                  minimumSignificantDigits: 3,
                }}
              />
              {!showCompanies && deal.expected_closing_date
                ? ` · ${format(new Date(deal.expected_closing_date), "d. MMM", { locale: dateFnsLocale })}`
                : ""}
              {deal.amount != null && deal.categories?.length ? ", " : ""}
              {formatDealCategories(dealCategories, deal.categories)}
            </p>
          </CardContent>
        </Card>
      </RecordContextProvider>
    </div>
  );
};
