import { addMinutes, format, isAfter, isBefore, startOfDay } from "date-fns";
import {
  ArrowRight,
  CalendarClock,
  CalendarDays,
  Clock,
  LayoutGrid,
  PartyPopper,
  Plus,
  Users,
} from "lucide-react";
import { useGetList, useGetMany, useTranslate, type Identifier } from "ra-core";
import { useMemo } from "react";
import { Link } from "react-router";
import { buttonVariants } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

import { useBusinessTerms, useOrganization } from "../packs/useOrganization";
import type { Contact, Deal, Reservation, RestaurantTable } from "../types";
import { ReservationRow, StatCard } from "./ReservationList";
import { activeReservationStatuses, getDayFilter } from "./reservationOptions";

const SOON_MINUTES = 60;

/**
 * The restaurant's home screen: what is happening today, in the order a
 * host needs it. Bookings to confirm first, then who arrives next, who is
 * seated, and how the tables look right now.
 */
export const RestaurantToday = () => {
  const translate = useTranslate();
  const terms = useBusinessTerms();
  const { data: organization } = useOrganization();
  const now = new Date();
  const today = startOfDay(now);

  const { data: reservations = [], isPending } = useGetList<Reservation>(
    "reservations",
    {
      filter: getDayFilter(today),
      sort: { field: "starts_at", order: "ASC" },
      pagination: { page: 1, perPage: 500 },
    },
  );
  const { data: tables = [] } = useGetList<RestaurantTable>(
    "restaurant_tables",
    {
      filter: { is_active: true },
      pagination: { page: 1, perPage: 500 },
      sort: { field: "label", order: "ASC" },
    },
  );
  const { data: deals = [] } = useGetList<Deal>("deals", {
    pagination: { page: 1, perPage: 200 },
    sort: { field: "expected_closing_date", order: "ASC" },
  });

  const contactIds = useMemo(
    () =>
      Array.from(
        new Set(
          reservations
            .map((reservation) => reservation.contact_id)
            .filter((id): id is Identifier => id != null),
        ),
      ),
    [reservations],
  );
  const { data: contacts = [] } = useGetMany<Contact>(
    "contacts",
    { ids: contactIds },
    { enabled: contactIds.length > 0 },
  );
  const tablesById = useMemo(
    () => new Map(tables.map((table) => [table.id, table])),
    [tables],
  );
  const contactsById = useMemo(
    () => new Map(contacts.map((contact) => [contact.id, contact])),
    [contacts],
  );

  const active = reservations.filter((r) =>
    activeReservationStatuses.includes(r.status),
  );
  const toConfirm = reservations.filter((r) => r.status === "pending");
  const seated = reservations.filter((r) => r.status === "seated");
  const arriving = reservations.filter(
    (r) =>
      r.status === "confirmed" &&
      isAfter(addMinutes(new Date(r.starts_at), 30), now),
  );

  const seatedTableIds = new Set(
    seated.map((r) => r.table_id).filter((id) => id != null),
  );
  const soonTableIds = new Set(
    active
      .filter((r) => r.status !== "seated")
      .filter((r) => {
        const start = new Date(r.starts_at);
        return (
          isBefore(start, addMinutes(now, SOON_MINUTES)) &&
          isAfter(addMinutes(start, r.duration_minutes ?? 90), now)
        );
      })
      .map((r) => r.table_id)
      .filter((id) => id != null && !seatedTableIds.has(id)),
  );
  const freeTables = tables.filter(
    (t) => !seatedTableIds.has(t.id) && !soonTableIds.has(t.id),
  );

  const upcomingEvents = deals
    .filter(
      (deal) =>
        !deal.archived_at &&
        deal.stage !== "lost" &&
        deal.stage !== "completed" &&
        deal.expected_closing_date &&
        !isBefore(new Date(deal.expected_closing_date), today),
    )
    .slice(0, 4);

  const hour = now.getHours();
  const greeting =
    hour < 12
      ? translate("crm.today.morning", { _: "Good morning" })
      : hour < 18
        ? translate("crm.today.afternoon", { _: "Good afternoon" })
        : translate("crm.today.evening", { _: "Good evening" });

  const covers = active.reduce((sum, r) => sum + (r.party_size ?? 0), 0);

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div className="flex flex-col gap-1">
          <p className="text-sm text-muted-foreground">
            {format(now, "EEEE, d MMMM")}
          </p>
          <h1 className="text-2xl font-semibold tracking-tight md:text-3xl">
            {greeting}
            {organization?.name ? `, ${organization.name}` : ""}
          </h1>
          <p className="text-muted-foreground">
            {isPending
              ? " "
              : active.length === 0
                ? translate("crm.today.summary_empty", {
                    _: "No bookings yet today.",
                  })
                : translate("crm.today.summary", {
                    _: `${active.length} bookings and ${covers} covers today${
                      toConfirm.length
                        ? `, ${toConfirm.length} waiting for your confirmation`
                        : ""
                    }.`,
                  })}
          </p>
        </div>
        <div className="flex gap-2">
          <Link
            to="/reservations"
            className={cn(
              buttonVariants({ variant: "outline" }),
              "flex-1 md:flex-none",
            )}
          >
            <CalendarDays />
            {translate("crm.today.day_view", { _: "Day view" })}
          </Link>
          <Link
            to="/reservations/create"
            className={cn(buttonVariants({}), "flex-1 md:flex-none")}
          >
            <Plus />
            {translate("crm.reservations.new", { _: "New reservation" })}
          </Link>
        </div>
      </header>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard
          label={translate("crm.reservations.stats.bookings", {
            _: "Bookings",
          })}
          value={active.length}
          icon={CalendarClock}
        />
        <StatCard
          label={translate("crm.reservations.stats.covers", { _: "Covers" })}
          value={covers}
          icon={Users}
        />
        <StatCard
          label={translate("crm.reservations.stats.pending", {
            _: "To confirm",
          })}
          value={toConfirm.length}
          icon={Clock}
          highlight={toConfirm.length > 0}
        />
        <StatCard
          label={translate("crm.today.free_tables", { _: "Free tables now" })}
          value={freeTables.length}
          icon={LayoutGrid}
        />
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="flex flex-col gap-6 lg:col-span-2">
          {isPending ? (
            <div className="flex flex-col gap-3">
              <Skeleton className="h-20 w-full" />
              <Skeleton className="h-20 w-full" />
              <Skeleton className="h-20 w-full" />
            </div>
          ) : reservations.length === 0 ? (
            <EmptyToday />
          ) : (
            <>
              <Section
                title={translate("crm.today.to_confirm", {
                  _: "Waiting for your confirmation",
                })}
                tone="attention"
                reservations={toConfirm}
                tablesById={tablesById}
                contactsById={contactsById}
              />
              <Section
                title={translate("crm.today.arriving", {
                  _: "Next arrivals",
                })}
                reservations={arriving.slice(0, 6)}
                tablesById={tablesById}
                contactsById={contactsById}
                more={arriving.length > 6 ? arriving.length - 6 : 0}
                emptyText={translate("crm.today.no_arrivals", {
                  _: "No more confirmed arrivals today.",
                })}
              />
              <Section
                title={translate("crm.today.seated", {
                  _: "At the tables now",
                })}
                reservations={seated}
                tablesById={tablesById}
                contactsById={contactsById}
              />
            </>
          )}
        </div>

        <aside className="flex flex-col gap-6">
          <Card className="gap-4 p-5">
            <div className="flex items-center justify-between">
              <h2 className="font-medium">
                {translate("crm.today.tables_now", { _: "Tables right now" })}
              </h2>
              <Link
                to="/restaurant_tables"
                className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
              >
                {translate("crm.today.see_all", { _: "See all" })}
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
            <div className="grid grid-cols-3 gap-2 text-center">
              <TableCount
                value={freeTables.length}
                label={translate("crm.today.free", { _: "Free" })}
                className="bg-emerald-50 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300"
              />
              <TableCount
                value={seatedTableIds.size}
                label={translate("crm.today.occupied", { _: "Occupied" })}
                className="bg-sky-50 text-sky-800 dark:bg-sky-950 dark:text-sky-300"
              />
              <TableCount
                value={soonTableIds.size}
                label={translate("crm.today.soon", { _: "Booked soon" })}
                className="bg-amber-50 text-amber-800 dark:bg-amber-950 dark:text-amber-300"
              />
            </div>
            {tables.length > 0 ? (
              <div className="flex flex-wrap gap-1.5">
                {tables.map((table) => (
                  <span
                    key={table.id}
                    title={`${table.label} · ${table.seats}`}
                    className={cn(
                      "inline-flex h-8 min-w-10 items-center justify-center rounded-md border px-2 text-xs font-medium tabular-nums",
                      seatedTableIds.has(table.id)
                        ? "border-sky-200 bg-sky-50 text-sky-800 dark:border-sky-900 dark:bg-sky-950 dark:text-sky-300"
                        : soonTableIds.has(table.id)
                          ? "border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-900 dark:bg-amber-950 dark:text-amber-300"
                          : "bg-background",
                    )}
                  >
                    {table.label}
                  </span>
                ))}
              </div>
            ) : null}
          </Card>

          <Card className="gap-3 p-5">
            <div className="flex items-center justify-between">
              <h2 className="font-medium">
                {translate("crm.today.upcoming_events", {
                  _: `Upcoming ${terms.deals.toLowerCase()}`,
                })}
              </h2>
              <Link
                to="/deals"
                className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
              >
                {translate("crm.today.see_all", { _: "See all" })}
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
            {upcomingEvents.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                {translate("crm.today.no_events", {
                  _: "Nothing planned yet.",
                })}
              </p>
            ) : (
              <ul className="flex flex-col gap-3">
                {upcomingEvents.map((deal) => (
                  <li key={deal.id}>
                    <Link
                      to={`/deals/${deal.id}/show`}
                      className="flex items-start gap-3 rounded-md hover:bg-accent/50"
                    >
                      <span className="flex h-10 w-10 shrink-0 flex-col items-center justify-center rounded-md bg-secondary text-secondary-foreground">
                        <span className="text-[10px] uppercase leading-none">
                          {format(
                            new Date(deal.expected_closing_date as string),
                            "MMM",
                          )}
                        </span>
                        <span className="text-sm font-semibold leading-tight">
                          {format(
                            new Date(deal.expected_closing_date as string),
                            "d",
                          )}
                        </span>
                      </span>
                      <span className="flex min-w-0 flex-col">
                        <span className="truncate text-sm font-medium">
                          {deal.name}
                        </span>
                        <span className="text-xs text-muted-foreground">
                          {stageLabel(deal.stage)}
                        </span>
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </aside>
      </div>
    </div>
  );
};

const stageLabel = (stage: string) =>
  stage
    .split("-")
    .map((part, i) => (i === 0 ? part[0].toUpperCase() + part.slice(1) : part))
    .join(" ");

const TableCount = ({
  value,
  label,
  className,
}: {
  value: number;
  label: string;
  className: string;
}) => (
  <div className={cn("rounded-lg px-2 py-3", className)}>
    <div className="text-xl font-semibold tabular-nums">{value}</div>
    <div className="text-xs">{label}</div>
  </div>
);

const Section = ({
  title,
  reservations,
  tablesById,
  contactsById,
  tone,
  more = 0,
  emptyText,
}: {
  title: string;
  reservations: Reservation[];
  tablesById: Map<Identifier, RestaurantTable>;
  contactsById: Map<Identifier, Contact>;
  tone?: "attention";
  more?: number;
  emptyText?: string;
}) => {
  const translate = useTranslate();
  if (reservations.length === 0 && !emptyText) return null;
  return (
    <section className="flex flex-col gap-2">
      <h2 className="flex items-center gap-2 text-sm font-medium">
        {tone === "attention" ? (
          <span className="h-2 w-2 rounded-full bg-amber-500" aria-hidden />
        ) : null}
        {title}
        {reservations.length ? (
          <span className="font-normal text-muted-foreground">
            {reservations.length + more}
          </span>
        ) : null}
      </h2>
      {reservations.length === 0 ? (
        <p className="text-sm text-muted-foreground">{emptyText}</p>
      ) : (
        <Card
          className={cn(
            "py-0",
            tone === "attention" && "border-amber-300 dark:border-amber-800",
          )}
        >
          <ul className="divide-y">
            {reservations.map((reservation) => (
              <ReservationRow
                key={reservation.id}
                reservation={reservation}
                table={
                  reservation.table_id != null
                    ? tablesById.get(reservation.table_id)
                    : undefined
                }
                contact={
                  reservation.contact_id != null
                    ? contactsById.get(reservation.contact_id)
                    : undefined
                }
              />
            ))}
          </ul>
          {more > 0 ? (
            <Link
              to="/reservations"
              className="flex items-center justify-center gap-1 border-t p-3 text-sm text-muted-foreground hover:text-foreground"
            >
              {translate("crm.today.more", {
                _: `${more} more in the day view`,
              })}
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          ) : null}
        </Card>
      )}
    </section>
  );
};

const EmptyToday = () => {
  const translate = useTranslate();
  return (
    <Card className="items-center gap-3 px-6 py-12 text-center">
      <span className="inline-flex h-12 w-12 items-center justify-center rounded-full bg-secondary">
        <PartyPopper className="h-6 w-6" aria-hidden />
      </span>
      <h2 className="text-lg font-medium">
        {translate("crm.today.empty_title", { _: "A quiet day so far" })}
      </h2>
      <p className="max-w-sm text-sm text-muted-foreground">
        {translate("crm.today.empty_text", {
          _: "When a guest calls or writes, add the booking here and it shows up on this screen.",
        })}
      </p>
      <Link to="/reservations/create" className={buttonVariants({})}>
        <Plus />
        {translate("crm.reservations.new", { _: "New reservation" })}
      </Link>
    </Card>
  );
};
