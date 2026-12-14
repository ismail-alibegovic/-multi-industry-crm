import { datatype, phone, random } from "faker/locale/en_US";

import type { Identifier } from "ra-core";

import type {
  Deal,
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
  { id: 0, name: "Glavna sala", position: 0 },
  { id: 1, name: "Bašta", position: 1 },
  { id: 2, name: "Separe", position: 2 },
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
  "Rođendan",
  "Godišnjica",
  "Poslovna večera",
  "Romantična večera",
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

export const bosnianFirstNames = [
  "Amra",
  "Haris",
  "Lejla",
  "Emir",
  "Selma",
  "Tarik",
  "Ajla",
  "Kenan",
  "Merima",
  "Adnan",
  "Dženana",
  "Mirza",
  "Lamija",
  "Edin",
  "Nejra",
  "Damir",
  "Belma",
  "Anel",
  "Azra",
  "Jasmin",
];

export const bosnianLastNames = [
  "Mehmedović",
  "Zukić",
  "Delić",
  "Imamović",
  "Begić",
  "Softić",
  "Kovačević",
  "Hadžić",
  "Husić",
  "Bašić",
  "Mujić",
  "Hodžić",
  "Halilović",
  "Omerović",
  "Selimović",
  "Karić",
  "Šehić",
  "Alić",
  "Hasanović",
  "Ibrahimović",
];

/** "22 gosta", "25 gostiju": Bosnian plural for a number of guests */
const bosnianGuests = (count: number) => {
  const last = count % 10;
  const lastTwo = count % 100;
  if (last === 1 && lastTwo !== 11) return `${count} gost`;
  if (last >= 2 && last <= 4 && (lastTwo < 12 || lastTwo > 14))
    return `${count} gosta`;
  return `${count} gostiju`;
};

const bosnianName = () =>
  `${random.arrayElement(bosnianFirstNames)} ${random.arrayElement(bosnianLastNames)}`;

/**
 * Today's bookings follow the clock: lunch and dinner at set times, and
 * each booking is finished, at the table or still to come depending on
 * when the demo is opened.
 */
const todaySchedule: Array<{
  time: [number, number];
  party: number;
  table: string;
  name: string;
  occasion?: string;
  notes?: string;
  pending?: boolean;
}> = [
  { time: [12, 0], party: 2, table: "T1", name: "Lejla Mehmedović" },
  {
    time: [12, 30],
    party: 6,
    table: "T6",
    name: "Edin Zukić",
    notes: "Poslovni ručak, račun na firmu",
  },
  { time: [13, 15], party: 4, table: "P3", name: "Amra Delić" },
  {
    time: [18, 30],
    party: 4,
    table: "T3",
    name: "Haris Imamović",
    notes: "Alergija na orašaste plodove",
  },
  {
    time: [19, 0],
    party: 2,
    table: "T2",
    name: "Selma Begić",
    notes: "Stalni gost, voli sto do prozora",
  },
  { time: [19, 15], party: 6, table: "P5", name: "Tarik Softić" },
  {
    time: [20, 0],
    party: 4,
    table: "T4",
    name: "Merima Kovačević",
    occasion: "Rođendan",
    notes: "Torta uz desert",
    pending: true,
  },
  { time: [20, 30], party: 2, table: "P1", name: "Adnan Hadžić" },
  {
    time: [20, 30],
    party: 5,
    table: "T5",
    name: "Nejra Husić",
    pending: true,
  },
  {
    time: [21, 0],
    party: 3,
    table: "P3",
    name: "Mirza Bašić",
    occasion: "Godišnjica",
  },
  {
    time: [21, 30],
    party: 2,
    table: "P2",
    name: "Belma Mujić",
    pending: true,
  },
];

const generateTodayReservations = (db: Db, firstId: number): Reservation[] => {
  const now = new Date();
  return todaySchedule.map((booking, index) => {
    const startsAt = setTime(now, booking.time[0], booking.time[1]);
    const duration = booking.party > 5 ? 150 : 90;
    const endsAt = new Date(startsAt.getTime() + duration * 60000);
    const status: ReservationStatus =
      endsAt <= now
        ? "completed"
        : startsAt <= now
          ? "seated"
          : booking.pending
            ? "pending"
            : "confirmed";
    const table = db.restaurant_tables.find((t) => t.label === booking.table);
    return {
      id: firstId + index,
      contact_id: null,
      guest_name: booking.name,
      guest_phone: phone.phoneNumber("+387 6# ### ###"),
      starts_at: startsAt.toISOString(),
      duration_minutes: duration,
      party_size: booking.party,
      table_id: table?.id ?? null,
      status,
      source: random.arrayElement(sources),
      occasion: booking.occasion ?? null,
      notes: booking.notes ?? null,
      sales_id: random.arrayElement(db.sales).id,
      created_at: new Date(startsAt.getTime() - 2 * 86400000).toISOString(),
    };
  });
};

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
    if (dayOffset === 0) {
      reservations.push(...generateTodayReservations(db, id));
      id += todaySchedule.length;
      continue;
    }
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
        guest_name: contact ? null : bosnianName(),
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
          "Sto do prozora ako je moguće",
          "Meni bez glutena",
          "Treba dječija stolica",
          "Slave, torta uz desert",
        ]),
        sales_id: random.arrayElement(db.sales).id,
        created_at: new Date(startsAt.getTime() - 3 * 86400000).toISOString(),
      });
    }
  }
  return reservations;
};

const restaurantEvents: Array<{
  name: string;
  category: string;
  guests: number;
  pricePerGuest: number;
  description: string;
}> = [
  {
    name: "Rođendanska večera",
    category: "birthday",
    guests: 18,
    pricePerGuest: 35,
    description: "Fiksni meni, tortu donosi porodica, muzika do 23:00.",
  },
  {
    name: "Novogodišnja zabava firme",
    category: "corporate-event",
    guests: 60,
    pricePerGuest: 45,
    description: "Cijeli restoran za večer, piće dobrodošlice i švedski sto.",
  },
  {
    name: "Svadbeno veselje",
    category: "wedding",
    guests: 120,
    pricePerGuest: 55,
    description: "Bašta i glavna sala, meni od tri slijeda, muzika uživo.",
  },
  {
    name: "Ručak tima",
    category: "corporate-event",
    guests: 14,
    pricePerGuest: 25,
    description: "Poslovni ručak, račun na firmu.",
  },
  {
    name: "Proslava diplome",
    category: "private-dining",
    guests: 30,
    pricePerGuest: 30,
    description: "Separe, slani zalogaji i zdravica.",
  },
  {
    name: "Ketering za otvaranje ureda",
    category: "catering",
    guests: 80,
    pricePerGuest: 18,
    description: "Hladni švedski sto dostavljen u 17:00, osoblje dva sata.",
  },
  {
    name: "Večera za godišnjicu",
    category: "private-dining",
    guests: 10,
    pricePerGuest: 50,
    description: "Spojeni stolovi do prozora, degustacijski meni uz vino.",
  },
  {
    name: "Zaruke",
    category: "private-dining",
    guests: 40,
    pricePerGuest: 38,
    description: "Bašta, cvijeće donose gosti, sto sa desertima.",
  },
  {
    name: "Novogodišnji doček",
    category: "other",
    guests: 90,
    pricePerGuest: 70,
    description: "Večera od pet slijedova, muzika uživo do 03:00.",
  },
  {
    name: "Pauze za kafu na konferenciji",
    category: "catering",
    guests: 100,
    pricePerGuest: 12,
    description: "Dvije pauze za kafu i ručak u kutijama, dva dana.",
  },
  {
    name: "Ručak za akiku",
    category: "private-dining",
    guests: 25,
    pricePerGuest: 32,
    description: "Nedjeljni ručak, dječiji meni za šestero.",
  },
  {
    name: "Večera kluba",
    category: "other",
    guests: 22,
    pricePerGuest: 30,
    description: "Mjesečna večera članova, isti meni kao prošli put.",
  },
];

const restaurantEventStages = [
  "inquiry",
  "inquiry",
  "menu-proposal",
  "menu-proposal",
  "deposit-paid",
  "deposit-paid",
  "confirmed",
  "confirmed",
  "confirmed",
  "completed",
  "completed",
  "lost",
];

/**
 * Events and catering for the restaurant demo, in place of the general
 * demo's sales deals.
 */
export const generateRestaurantEvents = (
  contacts: Array<{ id: Identifier; sales_id?: Identifier | null }>,
  companyIds: Identifier[],
  firstId: number,
): Deal[] => {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const indexByStage: Record<string, number> = {};
  return restaurantEvents.map((event, i) => {
    const stage = restaurantEventStages[i % restaurantEventStages.length];
    const daysAhead =
      stage === "completed"
        ? -datatype.number({ min: 3, max: 30 })
        : datatype.number({ min: 2, max: 60 });
    const eventDate = new Date(today);
    eventDate.setDate(today.getDate() + daysAhead);
    if (event.name === "Novogodišnji doček") {
      // New Year's Eve, this year or next
      eventDate.setMonth(11, 31);
      if (eventDate < today) eventDate.setFullYear(eventDate.getFullYear() + 1);
    }
    const contact = contacts.length ? random.arrayElement(contacts) : null;
    const createdAt = new Date(today);
    createdAt.setDate(today.getDate() - datatype.number({ min: 5, max: 40 }));
    const index = indexByStage[stage] ?? 0;
    indexByStage[stage] = index + 1;
    return {
      id: firstId + i,
      name: `${event.name} · ${bosnianGuests(event.guests)}`,
      company_id: companyIds.length ? random.arrayElement(companyIds) : 0,
      contact_ids: contact ? [contact.id] : [],
      categories: [event.category],
      stage,
      description: event.description,
      amount: event.guests * event.pricePerGuest,
      created_at: createdAt.toISOString(),
      updated_at: createdAt.toISOString(),
      expected_closing_date: eventDate.toISOString().split("T")[0],
      sales_id: contact?.sales_id ?? 0,
      index,
    };
  });
};
