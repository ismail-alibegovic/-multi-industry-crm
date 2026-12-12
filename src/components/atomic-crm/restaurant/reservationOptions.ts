import { addDays, format, isValid, parseISO, startOfDay } from "date-fns";

import type {
  Reservation,
  ReservationSource,
  ReservationStatus,
} from "../types";

export const reservationStatusOptions: Array<{
  id: ReservationStatus;
  name: string;
  className: string;
}> = [
  {
    id: "pending",
    name: "Pending",
    className:
      "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300",
  },
  {
    id: "confirmed",
    name: "Confirmed",
    className: "bg-sky-100 text-sky-800 dark:bg-sky-950 dark:text-sky-300",
  },
  {
    id: "seated",
    name: "Seated",
    className:
      "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300",
  },
  {
    id: "completed",
    name: "Completed",
    className: "bg-muted text-muted-foreground",
  },
  {
    id: "cancelled",
    name: "Cancelled",
    className: "bg-muted text-muted-foreground line-through",
  },
  {
    id: "no_show",
    name: "No-show",
    className: "bg-red-100 text-red-800 dark:bg-red-950 dark:text-red-300",
  },
];

export const getReservationStatus = (status: ReservationStatus) =>
  reservationStatusOptions.find((option) => option.id === status) ??
  reservationStatusOptions[0];

/** Statuses that still take up a table */
export const activeReservationStatuses: ReservationStatus[] = [
  "pending",
  "confirmed",
  "seated",
];

export const reservationSourceOptions: Array<{
  id: ReservationSource;
  name: string;
}> = [
  { id: "phone", name: "Phone" },
  { id: "walk_in", name: "Walk-in" },
  { id: "website", name: "Website" },
  { id: "instagram", name: "Instagram" },
  { id: "whatsapp", name: "WhatsApp" },
  { id: "email", name: "Email" },
  { id: "other", name: "Other" },
];

export const tableShapeOptions = [
  { id: "square", name: "Square" },
  { id: "round", name: "Round" },
  { id: "rectangle", name: "Rectangle" },
];

/** yyyy-MM-dd for the URL; today when missing or invalid */
export const parseDateParam = (value: string | null | undefined): Date => {
  if (!value) return startOfDay(new Date());
  const parsed = parseISO(value);
  return isValid(parsed) ? startOfDay(parsed) : startOfDay(new Date());
};

export const toDateParam = (date: Date | string) =>
  format(typeof date === "string" ? new Date(date) : date, "yyyy-MM-dd");

export const getDayFilter = (day: Date) => ({
  "starts_at@gte": startOfDay(day).toISOString(),
  "starts_at@lt": startOfDay(addDays(day, 1)).toISOString(),
});

/** Lunch until 4 PM, dinner after */
export const getService = (startsAt: string): "lunch" | "dinner" =>
  new Date(startsAt).getHours() < 16 ? "lunch" : "dinner";

/** After saving, go back to the day of the reservation */
export const reservationRedirect = (
  _resource?: string,
  _id?: unknown,
  data?: Partial<Reservation>,
) =>
  `reservations?date=${toDateParam(data?.starts_at ?? new Date().toISOString())}`;

/** A reservation needs either a guest from the guest book or a name */
export const validateReservation = (values: Record<string, any>) => {
  const errors: Record<string, string> = {};
  if (!values.contact_id && !values.guest_name?.trim()) {
    errors.guest_name = "Pick a guest from the list or type a name";
  }
  return errors;
};
