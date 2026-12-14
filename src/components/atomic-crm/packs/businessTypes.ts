import type { LucideIcon } from "lucide-react";
import {
  BedDouble,
  Briefcase,
  CalendarClock,
  Dumbbell,
  LayoutGrid,
  Scissors,
  UtensilsCrossed,
} from "lucide-react";

import type { BusinessType, DealStage, LabeledValue } from "../types";

/**
 * An extra top-level page that a business type adds to the navigation.
 */
export type PackNavItem = {
  /** Route path, also used to highlight the active tab */
  to: string;
  /** i18n key, with an English fallback in `fallback` */
  labelKey: string;
  fallback: string;
  icon: LucideIcon;
};

/**
 * Words that change with the business type: a restaurant has guests,
 * a salon has clients, a gym has members.
 */
export type PackTerms = {
  contacts: string;
  contact: string;
  deals: string;
  deal: string;
};

export type BusinessTypeDefinition = {
  id: BusinessType;
  label: string;
  tagline: string;
  description: string;
  icon: LucideIcon;
  /** Tailwind classes for the colored icon tile on the picker */
  accent: string;
  /** What the type gives you, shown as short bullets on the picker */
  highlights: string[];
  /** "available": its own module ships today. "next": core CRM now, module later */
  status: "available" | "next";
  terms: PackTerms;
  nav: PackNavItem[];
  /** Whether companies (accounts) make sense for this business type */
  showCompanies: boolean;
  dealStages: DealStage[];
  dealPipelineStatuses: string[];
  dealCategories: LabeledValue[];
};

const generalTerms: PackTerms = {
  contacts: "Contacts",
  contact: "Contact",
  deals: "Deals",
  deal: "Deal",
};

export const businessTypes: Record<BusinessType, BusinessTypeDefinition> = {
  general: {
    id: "general",
    label: "Small business",
    tagline: "Agencies, shops, freelancers and services",
    description:
      "A classic CRM: contacts, companies, a deals pipeline, tasks and notes.",
    icon: Briefcase,
    accent: "bg-sky-100 text-sky-700 dark:bg-sky-950 dark:text-sky-300",
    highlights: ["Contacts and companies", "Deals pipeline", "Tasks and notes"],
    status: "available",
    terms: generalTerms,
    nav: [],
    showCompanies: true,
    dealStages: [
      { value: "opportunity", label: "Opportunity" },
      { value: "proposal-sent", label: "Proposal sent" },
      { value: "in-negociation", label: "In negotiation" },
      { value: "won", label: "Won" },
      { value: "lost", label: "Lost" },
      { value: "delayed", label: "Delayed" },
    ],
    dealPipelineStatuses: ["won"],
    dealCategories: [
      { value: "other", label: "Other" },
      { value: "product", label: "Product sale" },
      { value: "service", label: "Service" },
      { value: "subscription", label: "Subscription" },
      { value: "project", label: "Project" },
    ],
  },
  restaurant: {
    id: "restaurant",
    label: "Restaurant",
    tagline: "Restaurants, cafés and bars",
    description:
      "Reservations, tables and a guest book that remembers every visit, plus events and catering.",
    icon: UtensilsCrossed,
    accent:
      "bg-orange-100 text-orange-700 dark:bg-orange-950 dark:text-orange-300",
    highlights: [
      "Reservations by day",
      "Tables and dining areas",
      "Guest history and occasions",
      "Events and catering pipeline",
    ],
    status: "available",
    terms: {
      contacts: "Guests",
      contact: "Guest",
      deals: "Events",
      deal: "Event",
    },
    nav: [
      {
        to: "/reservations",
        labelKey: "resources.reservations.name",
        fallback: "Reservations",
        icon: CalendarClock,
      },
      {
        to: "/restaurant_tables",
        labelKey: "resources.restaurant_tables.name",
        fallback: "Tables",
        icon: LayoutGrid,
      },
    ],
    showCompanies: false,
    dealStages: [
      { value: "inquiry", label: "Inquiry" },
      { value: "menu-proposal", label: "Menu proposal" },
      { value: "deposit-paid", label: "Deposit paid" },
      { value: "confirmed", label: "Confirmed" },
      { value: "completed", label: "Completed" },
      { value: "lost", label: "Lost" },
    ],
    dealPipelineStatuses: ["completed"],
    dealCategories: [
      { value: "private-dining", label: "Private dining" },
      { value: "corporate-event", label: "Corporate event" },
      { value: "wedding", label: "Wedding" },
      { value: "birthday", label: "Birthday" },
      { value: "catering", label: "Catering" },
      { value: "other", label: "Other" },
    ],
  },
  hotel: {
    id: "hotel",
    label: "Hotel",
    tagline: "Hotels, B&Bs and apartments",
    description:
      "Guest profiles, group and event sales, and follow-ups. Room bookings are the next module.",
    icon: BedDouble,
    accent:
      "bg-indigo-100 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300",
    highlights: [
      "Guest profiles and preferences",
      "Group and event sales",
      "Room bookings (coming next)",
    ],
    status: "next",
    terms: {
      contacts: "Guests",
      contact: "Guest",
      deals: "Group sales",
      deal: "Group sale",
    },
    nav: [],
    showCompanies: true,
    dealStages: [
      { value: "inquiry", label: "Inquiry" },
      { value: "proposal-sent", label: "Proposal sent" },
      { value: "contract-sent", label: "Contract sent" },
      { value: "deposit-paid", label: "Deposit paid" },
      { value: "confirmed", label: "Confirmed" },
      { value: "lost", label: "Lost" },
    ],
    dealPipelineStatuses: ["confirmed"],
    dealCategories: [
      { value: "group-stay", label: "Group stay" },
      { value: "conference", label: "Conference" },
      { value: "wedding", label: "Wedding" },
      { value: "corporate-rate", label: "Corporate rate" },
      { value: "other", label: "Other" },
    ],
  },
  salon: {
    id: "salon",
    label: "Salon & beauty",
    tagline: "Hair, beauty, nails and spa",
    description:
      "Client cards, notes on treatments and reminders. Appointments are the next module.",
    icon: Scissors,
    accent: "bg-pink-100 text-pink-700 dark:bg-pink-950 dark:text-pink-300",
    highlights: [
      "Client cards and history",
      "Packages and vouchers",
      "Appointments (coming next)",
    ],
    status: "next",
    terms: {
      contacts: "Clients",
      contact: "Client",
      deals: "Packages",
      deal: "Package",
    },
    nav: [],
    showCompanies: false,
    dealStages: [
      { value: "interested", label: "Interested" },
      { value: "consultation", label: "Consultation" },
      { value: "booked", label: "Booked" },
      { value: "sold", label: "Sold" },
      { value: "lost", label: "Lost" },
    ],
    dealPipelineStatuses: ["sold"],
    dealCategories: [
      { value: "package", label: "Package" },
      { value: "voucher", label: "Gift voucher" },
      { value: "bridal", label: "Bridal" },
      { value: "other", label: "Other" },
    ],
  },
  gym: {
    id: "gym",
    label: "Gym & studio",
    tagline: "Gyms, yoga and fitness studios",
    description:
      "Member profiles, trials and memberships as a pipeline. Classes and check-ins are the next module.",
    icon: Dumbbell,
    accent:
      "bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300",
    highlights: [
      "Member profiles",
      "Trials to memberships",
      "Classes and check-ins (coming next)",
    ],
    status: "next",
    terms: {
      contacts: "Members",
      contact: "Member",
      deals: "Memberships",
      deal: "Membership",
    },
    nav: [],
    showCompanies: false,
    dealStages: [
      { value: "lead", label: "Lead" },
      { value: "trial", label: "Trial" },
      { value: "offer-sent", label: "Offer sent" },
      { value: "member", label: "Member" },
      { value: "lost", label: "Lost" },
    ],
    dealPipelineStatuses: ["member"],
    dealCategories: [
      { value: "monthly", label: "Monthly" },
      { value: "yearly", label: "Yearly" },
      { value: "personal-training", label: "Personal training" },
      { value: "corporate", label: "Corporate" },
      { value: "other", label: "Other" },
    ],
  },
};

export const businessTypeList: BusinessTypeDefinition[] = [
  businessTypes.general,
  businessTypes.restaurant,
  businessTypes.hotel,
  businessTypes.salon,
  businessTypes.gym,
];

export const getBusinessType = (
  type: BusinessType | string | null | undefined,
): BusinessTypeDefinition =>
  businessTypes[(type as BusinessType) ?? "general"] ?? businessTypes.general;

export const currencyOptions = [
  { value: "EUR", label: "Euro (EUR)" },
  { value: "BAM", label: "Convertible mark (BAM)" },
  { value: "USD", label: "US dollar (USD)" },
  { value: "GBP", label: "British pound (GBP)" },
  { value: "CHF", label: "Swiss franc (CHF)" },
  { value: "RSD", label: "Serbian dinar (RSD)" },
];
