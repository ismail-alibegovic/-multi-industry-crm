import type { LucideIcon } from "lucide-react";
import {
  Building2,
  Handshake,
  LayoutDashboard,
  PartyPopper,
  Sun,
  Users,
} from "lucide-react";
import { useTranslate } from "ra-core";
import { useMemo } from "react";
import { matchPath, useLocation } from "react-router";

import { useBusinessTerms, useBusinessType } from "./useOrganization";

export type NavItem = {
  to: string;
  label: string;
  icon: LucideIcon;
};

/**
 * The main pages for the current business type, in the order a person
 * uses them. A restaurant starts its day on "Today", then reservations,
 * tables, guests and events. A general business keeps the classic CRM.
 */
export const useNavItems = (): NavItem[] => {
  const translate = useTranslate();
  const businessType = useBusinessType();
  const terms = useBusinessTerms();

  return useMemo(() => {
    const hasPackHome = businessType.nav.length > 0;
    const items: NavItem[] = [
      {
        to: "/",
        label: hasPackHome
          ? translate("crm.today.nav", { _: "Today" })
          : translate("ra.page.dashboard"),
        icon: hasPackHome ? Sun : LayoutDashboard,
      },
      ...businessType.nav.map((item) => ({
        to: item.to,
        label: translate(item.labelKey, {
          smart_count: 2,
          _: item.fallback,
        }),
        icon: item.icon,
      })),
      { to: "/contacts", label: terms.contacts, icon: Users },
    ];
    if (businessType.showCompanies) {
      items.push({
        to: "/companies",
        label: translate("resources.companies.name", { smart_count: 2 }),
        icon: Building2,
      });
    }
    items.push({
      to: "/deals",
      label: terms.deals,
      icon: hasPackHome ? PartyPopper : Handshake,
    });
    return items;
  }, [businessType, terms, translate]);
};

/**
 * Which nav item the current page belongs to, or false for pages outside
 * the main menu (settings, profile...).
 */
export const useCurrentNavPath = (items: NavItem[]): string | false => {
  const location = useLocation();
  if (matchPath("/", location.pathname)) return "/";
  // Reservations are opened from the day board, so they belong to it
  if (matchPath("/reservations/*", location.pathname)) return "/";
  return (
    items.find(
      (item) => item.to !== "/" && matchPath(`${item.to}/*`, location.pathname),
    )?.to ?? false
  );
};
