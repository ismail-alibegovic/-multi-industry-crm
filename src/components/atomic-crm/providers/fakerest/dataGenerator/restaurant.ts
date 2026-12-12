import { datatype, phone, random } from "faker/locale/en_US";

import type {
  DiningArea,
  Organization,
  Reservation,
  ReservationSource,
  ReservationStatus,
  RestaurantTable,
} from "../../../types";
import type { Db } from "./types";

export const generateOrganizations = (): Organization[] => [
  {
    id: "00000000-0000-4000-8000-000000000001",
    name: "Demo business",
    business_type: "general",
    enabled_packs: [],
    currency: "EUR",
    locale: "en",
    timezone: "Europe/Sarajevo",
    // The demo opens on the business-type picker so it can be tried out
    onboarding_completed: false,
    created_at: new Date().toISOString(),
  },
];

export const generateDiningAreas = (): DiningArea[] => [
  { id: 0, name: "Main room", position: 0 },
  { id: 1, name: "Terrace", position: 1 },
  { id: 2, name: "Private room", position: 2 },
];

const tableLayout: Array<[number, string, number, RestaurantTable["shape"]]> = [
  [0, "T1", 2, "square"],
  [0, "T2", 2, "square"],
  [0, "T3", 4, "square"],
  [0, "T4", 4, "square"],
  [0, "T5", 4, "round"],
  [0, "T6", 6, "rectangle"],
  [1, "P1", 2, "round"],
  [1, "P2", 2, "round"],
  [1, "P3", 4, "round"],
  [1, "P4", 4, "round"],
  [1, "P5", 8, "rectangle"],
  [2, "VIP", 12, "rectangle"],
];

export const generateRestaurantTables = (): RestaurantTable[] =>
  tableLayout.map(([dining_area_id, label, seats, shape], id) => ({
    id,
    label,
    seats,
    shape,
    dining_area_id,
    is_active: true,
  }));

const occasions = [
  null,
  null,
  null,
  null,
  "Birthday",
  "Anniversary",
  "Business dinner",
  "Date night",
];

const sources: ReservationSource[] = [
  "phone",
  "phone",
  "website",
  "website",
  "instagram",
  "whatsapp",
  "walk_in",
  "email",
];

const setTime = (date: Date, hours: number, minutes: number) => {
  const result = new Date(date);
  result.setHours(hours, minutes, 0, 0);
  return result;
};

/**
 * Reservations from two weeks ago to two weeks ahead, at lunch and dinner,
 * so the day view always has something to show.
 */
export const generateReservations = (db: Db): Reservation[] => {
  const reservations: Reservation[] = [];
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  let id = 0;
  for (let dayOffset = -14; dayOffset <= 14; dayOffset++) {
    const day = new Date(today);
    day.setDate(today.getDate() + dayOffset);
    const count = datatype.number({ min: 4, max: 10 });
    for (let i = 0; i < count; i++) {
      const isLunch = datatype.number({ min: 0, max: 3 }) === 0;
      const hour = isLunch
        ? datatype.number({ min: 12, max: 14 })
        : datatype.number({ min: 18, max: 21 });
      const minutes = random.arrayElement([0, 15, 30, 45]);
      const startsAt = setTime(day, hour, minutes);
      const partySize = random.arrayElement([2, 2, 2, 3, 4, 4, 5, 6, 8]);
      const table = random.arrayElement(
        db.restaurant_tables.filter((t) => t.seats >= partySize),
      );
      const isKnownGuest = datatype.number({ min: 0, max: 2 }) > 0;
      const contact = isKnownGuest ? random.arrayElement(db.contacts) : null;
      let status: ReservationStatus;
      if (dayOffset < 0) {
        status = random.arrayElement<ReservationStatus>([
          "completed",
          "completed",
          "completed",
          "completed",
          "no_show",
          "cancelled",
        ]);
      } else if (dayOffset === 0) {
        status = random.arrayElement<ReservationStatus>([
          "confirmed",
          "confirmed",
          "pending",
          "seated",
        ]);
      } else {
        status = random.arrayElement<ReservationStatus>([
          "confirmed",
          "confirmed",
          "confirmed",
          "pending",
          "cancelled",
        ]);
      }
      reservations.push({
        id: id++,
        contact_id: contact?.id ?? null,
        guest_name: contact
          ? null
          : `${random.arrayElement(["Amra", "Haris", "Lejla", "Emir", "Selma", "Tarik", "Ajla", "Kenan"])} ${random.arrayElement(["Hodžić", "Kovačević", "Begić", "Delić", "Mujić", "Hadžić"])}`,
        guest_phone: contact ? null : phone.phoneNumber("+387 6# ### ###"),
        starts_at: startsAt.toISOString(),
        duration_minutes: partySize > 5 ? 150 : 90,
        party_size: partySize,
        table_id: table?.id ?? null,
        status,
        source: random.arrayElement(sources),
        occasion: random.arrayElement(occasions),
        notes: random.arrayElement([
          null,
          null,
          null,
          "Window seat if possible",
          "Gluten-free menu",
          "High chair needed",
          "Celebrating, bring the cake at dessert",
        ]),
        sales_id: random.arrayElement(db.sales).id,
        created_at: new Date(startsAt.getTime() - 3 * 86400000).toISOString(),
      });
    }
  }
  return reservations;
};
