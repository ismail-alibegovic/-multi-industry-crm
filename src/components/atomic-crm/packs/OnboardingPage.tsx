import { useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, ArrowRight, Check, Loader2 } from "lucide-react";
import { useDataProvider, useNotify, useTranslate } from "ra-core";
import { useEffect, useId, useState } from "react";
import { useNavigate } from "react-router";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Notification } from "@/components/admin/notification";
import { cn } from "@/lib/utils";

import type { CrmDataProvider } from "../providers/types";
import {
  useConfigurationContext,
  useConfigurationUpdater,
  type ConfigurationContextValue,
} from "../root/ConfigurationContext";
import { useConfigurationLoader } from "../root/useConfigurationLoader";
import { LoginSkeleton } from "../login/LoginSkeleton";
import type { BusinessType } from "../types";
import {
  businessTypeList,
  currencyOptions,
  getBusinessType,
  type BusinessTypeDefinition,
} from "./businessTypes";
import { useOrganization, useUpdateOrganization } from "./useOrganization";
import { usePackText } from "./usePackText";

/**
 * Full-screen, two-step setup shown after sign-up:
 * 1. pick the kind of business, 2. name it and pick a currency.
 * Admins can come back here later to change the business type.
 */
export const OnboardingPage = () => {
  useConfigurationLoader();
  const translate = useTranslate();
  const packText = usePackText();
  const navigate = useNavigate();
  const notify = useNotify();
  const queryClient = useQueryClient();
  const dataProvider = useDataProvider<CrmDataProvider>();
  const config = useConfigurationContext();
  const setConfig = useConfigurationUpdater();
  const { data: organization, isPending } = useOrganization();
  const { mutateAsync: updateOrganization } = useUpdateOrganization();

  const [step, setStep] = useState<1 | 2>(1);
  const [businessType, setBusinessType] = useState<BusinessType>("general");
  const [name, setName] = useState("");
  const [currency, setCurrency] = useState("EUR");
  const [applyPipeline, setApplyPipeline] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const nameId = useId();
  const currencyId = useId();
  const pipelineId = useId();

  useEffect(() => {
    if (organization) {
      setBusinessType(organization.business_type);
      setName(organization.name === "My business" ? "" : organization.name);
      setCurrency(organization.currency ?? "EUR");
    }
  }, [organization]);

  if (isPending) return <LoginSkeleton />;

  const isChange = organization?.onboarding_completed === true;
  const selected = getBusinessType(businessType);
  const typeChanged = organization?.business_type !== businessType;

  const finish = async () => {
    setIsSaving(true);
    try {
      await updateOrganization({
        name: name.trim(),
        business_type: businessType,
        currency,
        enabled_packs:
          selected.status === "available" && selected.id !== "general"
            ? [selected.id]
            : [],
        onboarding_completed: true,
      });

      const nextConfig: ConfigurationContextValue = {
        ...config,
        title: name.trim(),
        currency,
        ...(applyPipeline
          ? {
              dealStages: selected.dealStages,
              dealPipelineStatuses: selected.dealPipelineStatuses,
              dealCategories: selected.dealCategories,
            }
          : {}),
      };
      try {
        await dataProvider.updateConfiguration(nextConfig);
      } catch {
        // Only admins can save settings; the business itself is saved anyway
      }
      setConfig(nextConfig);
      queryClient.invalidateQueries({ queryKey: ["configuration"] });

      notify("crm.onboarding.saved", {
        type: "success",
        messageArgs: {
          _: `${selected.label} setup is ready`,
          name: packText.label(selected),
        },
      });
      navigate("/");
    } catch (error) {
      notify(
        error instanceof Error ? error.message : "crm.onboarding.save_failed",
        { type: "error", messageArgs: { _: "Could not save your business" } },
      );
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-secondary/60 to-background">
      <div className="max-w-5xl mx-auto px-4 py-10 md:py-16">
        <StepIndicator step={step} />

        {step === 1 ? (
          <section aria-labelledby="onboarding-type-title">
            <h1
              id="onboarding-type-title"
              className="font-display text-3xl font-medium tracking-tight text-center md:text-[40px]"
            >
              {isChange
                ? translate("crm.onboarding.change_title", {
                    _: "Change your business type",
                  })
                : translate("crm.onboarding.title", {
                    _: "What kind of business do you run?",
                  })}
            </h1>
            <p className="mt-3 text-center text-muted-foreground max-w-xl mx-auto">
              {translate("crm.onboarding.subtitle", {
                _: "We'll set up the right pages, words and pipeline for you. You can change this later in the menu.",
              })}
            </p>

            <div
              role="radiogroup"
              aria-labelledby="onboarding-type-title"
              className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3"
            >
              {businessTypeList.map((type) => (
                <BusinessTypeCard
                  key={type.id}
                  type={type}
                  isSelected={businessType === type.id}
                  onSelect={() => setBusinessType(type.id)}
                />
              ))}
            </div>

            <div className="mt-10 flex justify-center gap-3">
              {isChange ? (
                <Button variant="ghost" onClick={() => navigate(-1)}>
                  {translate("ra.action.cancel")}
                </Button>
              ) : null}
              <Button size="lg" onClick={() => setStep(2)}>
                {translate("crm.onboarding.continue_with", {
                  _: `Continue with ${selected.label}`,
                  name: packText.label(selected),
                })}
                <ArrowRight className="ml-1 h-4 w-4" />
              </Button>
            </div>
          </section>
        ) : (
          <section
            aria-labelledby="onboarding-details-title"
            className="max-w-lg mx-auto"
          >
            <div className="flex items-center justify-center gap-3">
              <span
                className={cn(
                  "inline-flex h-12 w-12 items-center justify-center rounded-xl",
                  selected.accent,
                )}
              >
                <selected.icon className="h-6 w-6" aria-hidden />
              </span>
            </div>
            <h1
              id="onboarding-details-title"
              className="mt-4 font-display text-3xl font-medium tracking-tight text-center md:text-[40px]"
            >
              {translate("crm.onboarding.details_title", {
                _: "A few details",
              })}
            </h1>
            <p className="mt-2 text-center text-muted-foreground">
              {packText.description(selected)}
            </p>

            <form
              className="mt-8 space-y-6 rounded-2xl border bg-card p-6 shadow-sm"
              onSubmit={(event) => {
                event.preventDefault();
                if (name.trim()) finish();
              }}
            >
              <div className="flex flex-col gap-2">
                <Label htmlFor={nameId}>
                  {translate("crm.onboarding.business_name", {
                    _: "Business name",
                  })}
                </Label>
                <Input
                  id={nameId}
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  placeholder={
                    selected.id === "restaurant"
                      ? "Restoran Baščaršija"
                      : selected.id === "hotel"
                        ? "Hotel Vidikovac"
                        : "Studio Nova"
                  }
                  autoFocus
                  required
                />
              </div>

              <div className="flex flex-col gap-2">
                <Label htmlFor={currencyId}>
                  {translate("crm.onboarding.currency", { _: "Currency" })}
                </Label>
                <select
                  id={currencyId}
                  value={currency}
                  onChange={(event) => setCurrency(event.target.value)}
                  className="h-9 w-full rounded-md border border-input bg-transparent px-3 text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 dark:bg-input/30"
                >
                  {currencyOptions.map((option) => (
                    <option key={option.value} value={option.value}>
                      {translate(`crm.onboarding.currencies.${option.value}`, {
                        _: option.label,
                      })}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex items-start gap-3">
                <Checkbox
                  id={pipelineId}
                  checked={applyPipeline}
                  onCheckedChange={(checked) => setApplyPipeline(!!checked)}
                  className="mt-0.5"
                />
                <div className="grid gap-1">
                  <Label htmlFor={pipelineId}>
                    {translate("crm.onboarding.apply_pipeline", {
                      _: `Use the ${selected.terms.deals.toLowerCase()} pipeline for ${selected.label.toLowerCase()}`,
                      deals: packText.term(selected, "deals").toLowerCase(),
                      name: packText.label(selected),
                    })}
                  </Label>
                  <p className="text-sm text-muted-foreground">
                    {selected.dealStages
                      .map((stage) => packText.stage(stage))
                      .join(" → ")}
                  </p>
                  {isChange && typeChanged && applyPipeline ? (
                    <p className="text-sm text-primary">
                      {translate("crm.onboarding.pipeline_warning", {
                        _: "This replaces your current stages. Existing items keep their old stage names until you move them.",
                      })}
                    </p>
                  ) : null}
                </div>
              </div>

              <div className="flex items-center justify-between gap-3 pt-2">
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => setStep(1)}
                >
                  <ArrowLeft className="mr-1 h-4 w-4" />
                  {translate("ra.action.back", { _: "Back" })}
                </Button>
                <Button
                  type="submit"
                  size="lg"
                  disabled={!name.trim() || isSaving}
                >
                  {isSaving ? (
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  ) : null}
                  {isChange
                    ? translate("ra.action.save")
                    : translate("crm.onboarding.finish", {
                        _: "Open my CRM",
                      })}
                </Button>
              </div>
            </form>
          </section>
        )}
      </div>
      <Notification />
    </div>
  );
};

OnboardingPage.path = "/onboarding";

const StepIndicator = ({ step }: { step: 1 | 2 }) => {
  const translate = useTranslate();
  return (
    <ol
      className="mb-8 flex items-center justify-center gap-2 text-sm text-muted-foreground"
      aria-label={translate("crm.onboarding.steps", { _: "Setup steps" })}
    >
      {[1, 2].map((index) => (
        <li
          key={index}
          aria-current={step === index ? "step" : undefined}
          className={cn(
            "h-1.5 w-10 rounded-full transition-colors",
            step >= index ? "bg-primary" : "bg-muted",
          )}
        >
          <span className="sr-only">
            {translate("crm.onboarding.step", {
              _: `Step ${index} of 2`,
              index,
            })}
          </span>
        </li>
      ))}
    </ol>
  );
};

const BusinessTypeCard = ({
  type,
  isSelected,
  onSelect,
}: {
  type: BusinessTypeDefinition;
  isSelected: boolean;
  onSelect: () => void;
}) => {
  const translate = useTranslate();
  const packText = usePackText();
  return (
    <button
      type="button"
      role="radio"
      aria-checked={isSelected}
      onClick={onSelect}
      className={cn(
        "group relative flex h-full flex-col rounded-2xl border bg-card p-5 text-left shadow-sm transition-all",
        "hover:-translate-y-0.5 hover:shadow-md focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
        isSelected
          ? "border-primary ring-2 ring-primary/30"
          : "border-border hover:border-foreground/20",
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <span
          className={cn(
            "inline-flex h-11 w-11 items-center justify-center rounded-xl",
            type.accent,
          )}
        >
          <type.icon className="h-5 w-5" aria-hidden />
        </span>
        {isSelected ? (
          <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-primary text-primary-foreground">
            <Check className="h-3.5 w-3.5" aria-hidden />
          </span>
        ) : type.status === "next" ? (
          <Badge variant="outline">
            {translate("crm.onboarding.module_next", { _: "Module next" })}
          </Badge>
        ) : null}
      </div>
      <h2 className="mt-4 text-lg font-semibold">{packText.label(type)}</h2>
      <p className="text-sm text-muted-foreground">{packText.tagline(type)}</p>
      <ul className="mt-4 space-y-1.5 text-sm">
        {packText.highlights(type).map((highlight) => (
          <li key={highlight} className="flex items-center gap-2">
            <Check
              className="h-3.5 w-3.5 shrink-0 text-muted-foreground"
              aria-hidden
            />
            {highlight}
          </li>
        ))}
      </ul>
    </button>
  );
};
