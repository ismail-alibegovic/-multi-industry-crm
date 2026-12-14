import {
  addDays,
  addMinutes,
  format,
  isAfter,
  isBefore,
  isSameDay,
  startOfDay,
} from "date-fns";
import {
  ArrowRight,
  Check,
  ChevronLeft,
  ChevronRight,
  MoreHorizontal,
  Plus,
} from "lucide-react";
import {
  useGetList,
  useGetMany,
  useNotify,
  useTranslate,
  useUpdate,
  type Identifier,
} from "ra-core";
import { useEffect, useMemo, useState, type ReactNode } from "react";
import { Link, useSearchParams } from "react-router";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

import { useDateFnsLocale } from "../misc/useDateFnsLocale";
import { useBusinessType } from "../packs/useOrganization";
import type {
  Contact,
  Deal,
  Reservation,
  ReservationStatus,
  RestaurantTable,
} from "../types";
import {
  activeReservationStatuses,
  getDayFilter,
  getService,
  parseDateParam,
  toDateParam,
} from "./reservationOptions";

/** A booking that starts within this many minutes holds its table */
const SOON_MINUTES = 60;

type Filter = "all" | "pending" | "seated";

/** The next status a host moves a booking to with one tap */
const nextStatus: Partial<Record<ReservationStatus, ReservationStatus>> = {
  pending: "confirmed",
  confirmed: "seated",
  seated: "completed",
};

const isDone = (status: ReservationStatus) =>
  !activeReservationStatuses.includes(status);

/** Ticks every minute so "now" and the table plan stay current */
const useNow = () => {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 60_000);
    return () => window.clearInterval(id);
  }, []);
  return now;
};

/**
 * The restaurant's one screen for a day: who is coming and when, what
 * still needs a yes, and how the dining room looks. Today by default, any
 * other day with the arrows. Reservations live here, not on a second page.
 */
export const RestaurantToday = () => {
  const translate = useTranslate();
  const dateLocale = useDateFnsLocale();
  const [searchParams, setSearchParams] = useSearchParams();
  const now = useNow();
  const day = parseDateParam(searchParams.get("date"));
  const dayParam = toDateParam(day);
  const isToday = isSameDay(day, now);
  const [filter, setFilter] = useState<Filter>("all");

  const goTo = (date: Date) => {
    const next = new URLSearchParams(searchParams);
    if (isSameDay(date, new Date())) next.delete("date");
    else next.set("date", toDateParam(date));
    setSearchParams(next, { replace: true });
  };

  const { data: reservations = [], isPending } = useGetList<Reservation>(
    "reservations",
    {
      filter: getDayFilter(day),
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
  const { data: events = [] } = useGetList<Deal>("deals", {
    filter: { "expected_closing_date@gte": toDateParam(startOfDay(now)) },
    pagination: { page: 1, perPage: 20 },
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

  const kept = reservations.filter(
    (r) => r.status !== "cancelled" && r.status !== "no_show",
  );
  const guests = kept.reduce((sum, r) => sum + (r.party_size ?? 0), 0);
  const pending = reservations.filter((r) => r.status === "pending");
  const seated = reservations.filter((r) => r.status === "seated");
  const tableStates = getTableStates(tables, reservations, now, isToday);
  const freeCount = tableStates.filter((t) => t.state === "free").length;

  const visible =
    filter === "pending"
      ? pending
      : filter === "seated"
        ? seated
        : reservations;

  const dayWord = isToday
    ? translate("crm.today.today", { _: "Today" })
    : isSameDay(day, addDays(now, 1))
      ? translate("crm.today.tomorrow", { _: "Tomorrow" })
      : isSameDay(day, addDays(now, -1))
        ? translate("crm.today.yesterday", { _: "Yesterday" })
        : capitalize(format(day, "EEEE", { locale: dateLocale }));

  const guestsText = translate("crm.today.guests", {
    smart_count: guests,
    _: guests === 1 ? "%{smart_count} guest" : "%{smart_count} guests",
  });
  const bookingsText = translate("crm.today.bookings", {
    smart_count: kept.length,
    _: kept.length === 1 ? "%{smart_count} booking" : "%{smart_count} bookings",
  });

  return (
    <div className="flex flex-col gap-6 pb-6">
      <header className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div className="flex min-w-0 flex-col gap-2">
          <div className="flex items-center gap-1 text-xs font-semibold uppercase tracking-[0.12em] text-muted-foreground">
            <DayArrow
              label={translate("crm.reservations.previous_day", {
                _: "Previous day",
              })}
              onClick={() => goTo(addDays(day, -1))}
            >
              <ChevronLeft className="size-4" />
            </DayArrow>
            <span className="px-1">
              {format(day, "EEEE, d. MMMM", { locale: dateLocale })}
            </span>
            <DayArrow
              label={translate("crm.reservations.next_day", {
                _: "Next day",
              })}
              onClick={() => goTo(addDays(day, 1))}
            >
              <ChevronRight className="size-4" />
            </DayArrow>
            {!isToday ? (
              <button
                type="button"
                onClick={() => goTo(new Date())}
                className="ml-2 min-h-11 rounded-full px-3 text-primary normal-case tracking-normal hover:underline md:min-h-8"
              >
                {translate("crm.today.back_to_today", {
                  _: "Back to today",
                })}
              </button>
            ) : null}
          </div>
          <h1 className="font-display text-[30px] leading-[1.1] font-medium tracking-tight text-foreground md:text-[40px]">
            {isPending
              ? dayWord
              : kept.length === 0
                ? translate("crm.today.headline_empty", {
                    day: dayWord,
                    _: "%{day}: no bookings yet",
                  })
                : translate("crm.today.headline", {
                    day: dayWord,
                    guests: guestsText,
                    bookings: bookingsText,
                    _: "%{day}: %{guests} in %{bookings}",
                  })}
          </h1>
          {!isPending ? (
            <p className="text-[15px] text-muted-foreground">
              {pending.length > 0
                ? translate("crm.today.pending_line", {
                    smart_count: pending.length,
                    _:
                      pending.length === 1
                        ? "%{smart_count} booking is waiting for your confirmation."
                        : "%{smart_count} bookings are waiting for your confirmation.",
                  })
                : kept.length > 0
                  ? translate("crm.today.all_confirmed", {
                      _: "Every booking is confirmed.",
                    })
                  : null}{" "}
              {tables.length > 0
                ? isToday
                  ? translate("crm.today.free_line", {
                      free: freeCount,
                      total: tables.length,
                      _: "Free tables right now: %{free} of %{total}.",
                    })
                  : translate("crm.today.free_line_day", {
                      free: freeCount,
                      total: tables.length,
                      _: "Tables without a booking: %{free} of %{total}.",
                    })
                : null}
            </p>
          ) : null}
        </div>
        <Link
          to={`/reservations/create?date=${dayParam}`}
          className={cn(
            buttonVariants({ size: "lg" }),
            "h-11 shrink-0 rounded-full px-5",
          )}
        >
          <Plus />
          {translate("crm.reservations.new", { _: "New reservation" })}
        </Link>
      </header>

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
        <section className="overflow-hidden rounded-xl bg-card shadow-card ring-1 ring-border">
          <div className="flex flex-col gap-3 border-b px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
            <h2 className="font-display text-xl font-medium">
              {translate("crm.today.schedule", { _: "Schedule" })}
            </h2>
            <div
              role="group"
              aria-label={translate("crm.today.filter", {
                _: "Show bookings",
              })}
              className="flex rounded-full bg-muted p-1"
            >
              <FilterButton
                active={filter === "all"}
                onClick={() => setFilter("all")}
                label={translate("crm.today.filter_all", { _: "All" })}
                count={reservations.length}
              />
              <FilterButton
                active={filter === "pending"}
                onClick={() => setFilter("pending")}
                label={translate("crm.today.filter_pending", {
                  _: "To confirm",
                })}
                count={pending.length}
              />
              <FilterButton
                active={filter === "seated"}
                onClick={() => setFilter("seated")}
                label={translate("crm.today.filter_seated", {
                  _: "Seated",
                })}
                count={seated.length}
              />
            </div>
          </div>

          {isPending ? (
            <div className="flex flex-col gap-3 p-5">
              <Skeleton className="h-12 w-full" />
              <Skeleton className="h-12 w-full" />
              <Skeleton className="h-12 w-full" />
            </div>
          ) : visible.length === 0 ? (
            <EmptySchedule filter={filter} dayParam={dayParam} />
          ) : (
            <Schedule
              reservations={visible}
              tablesById={tablesById}
              contactsById={contactsById}
              now={now}
              showNow={isToday && filter === "all"}
            />
          )}
        </section>

        <aside className="flex flex-col gap-6">
          <TablePlan states={tableStates} isToday={isToday} />
          <WatchList
            reservations={reservations}
            tablesById={tablesById}
            contactsById={contactsById}
            isToday={isToday}
          />
          <UpcomingEvents events={events} />
        </aside>
      </div>
    </div>
  );
};

const capitalize = (text: string) =>
  text.charAt(0).toUpperCase() + text.slice(1);

const DayArrow = ({
  label,
  onClick,
  children,
}: {
  label: string;
  onClick: () => void;
  children: ReactNode;
}) => (
  <button
    type="button"
    aria-label={label}
    onClick={onClick}
    className="inline-flex size-11 items-center justify-center rounded-full text-foreground transition-colors hover:bg-card md:size-8"
  >
    {children}
  </button>
);

const FilterButton = ({
  active,
  onClick,
  label,
  count,
}: {
  active: boolean;
  onClick: () => void;
  label: string;
  count: number;
}) => (
  <button
    type="button"
    aria-pressed={active}
    onClick={onClick}
    className={cn(
      "inline-flex min-h-11 flex-1 items-center justify-center gap-1.5 rounded-full px-3 text-sm whitespace-nowrap transition-colors sm:min-h-9 sm:flex-none",
      active
        ? "bg-card font-medium text-foreground shadow-card"
        : "text-muted-foreground hover:text-foreground",
    )}
  >
    {label}
    <span className="tabular-nums text-muted-foreground">{count}</span>
  </button>
);

const Schedule = ({
  reservations,
  tablesById,
  contactsById,
  now,
  showNow,
}: {
  reservations: Reservation[];
  tablesById: Map<Identifier, RestaurantTable>;
  contactsById: Map<Identifier, Contact>;
  now: Date;
  showNow: boolean;
}) => {
  const translate = useTranslate();
  const services = (["lunch", "dinner"] as const)
    .map((service) => ({
      service,
      items: reservations.filter((r) => getService(r.starts_at) === service),
    }))
    .filter((group) => group.items.length > 0);

  // The "now" line goes before the first booking that hasn't started yet
  const nowBeforeId = showNow
    ? reservations.find((r) => isAfter(new Date(r.starts_at), now))?.id
    : undefined;
  const nowAtEnd =
    showNow &&
    nowBeforeId == null &&
    reservations.some((r) => isBefore(new Date(r.starts_at), now));

  return (
    <div className="pb-2">
      {services.map(({ service, items }) => {
        const covers = items
          .filter((r) => r.status !== "cancelled" && r.status !== "no_show")
          .reduce((sum, r) => sum + (r.party_size ?? 0), 0);
        const isLastGroup = service === services[services.length - 1].service;
        return (
          <div key={service}>
            <h3 className="px-5 pt-5 pb-2 text-xs font-semibold uppercase tracking-[0.1em] text-muted-foreground">
              {service === "lunch"
                ? translate("crm.reservations.lunch", { _: "Lunch" })
                : translate("crm.reservations.dinner", { _: "Dinner" })}
              {" · "}
              {translate("crm.today.guests", {
                smart_count: covers,
                _:
                  covers === 1
                    ? "%{smart_count} guest"
                    : "%{smart_count} guests",
              })}
            </h3>
            <ul className="divide-y divide-muted">
              {items.map((reservation) => (
                <ScheduleItem
                  key={reservation.id}
                  showNowBefore={reservation.id === nowBeforeId}
                  now={now}
                >
                  <ScheduleRow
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
                    now={now}
                  />
                </ScheduleItem>
              ))}
              {nowAtEnd && isLastGroup ? <NowLine now={now} /> : null}
            </ul>
          </div>
        );
      })}
    </div>
  );
};

const ScheduleItem = ({
  showNowBefore,
  now,
  children,
}: {
  showNowBefore: boolean;
  now: Date;
  children: ReactNode;
}) => (
  <>
    {showNowBefore ? <NowLine now={now} /> : null}
    {children}
  </>
);

const NowLine = ({ now }: { now: Date }) => {
  const translate = useTranslate();
  return (
    <li className="flex items-center gap-3 border-none px-5 py-1.5" aria-hidden>
      <span className="text-xs font-semibold text-primary tabular-nums">
        {translate("crm.today.now", {
          time: format(now, "HH:mm"),
          _: "Now %{time}",
        })}
      </span>
      <span className="h-px flex-1 bg-primary/50" />
    </li>
  );
};

const ScheduleRow = ({
  reservation,
  table,
  contact,
  now,
}: {
  reservation: Reservation;
  table?: RestaurantTable;
  contact?: Contact;
  now: Date;
}) => {
  const translate = useTranslate();
  const notify = useNotify();
  const [update, { isPending }] = useUpdate();
  const startsAt = new Date(reservation.starts_at);
  const done = isDone(reservation.status);
  const isPendingRow = reservation.status === "pending";
  const guestName = contact
    ? `${contact.first_name} ${contact.last_name}`
    : (reservation.guest_name ??
      translate("crm.reservations.walk_in", { _: "Walk-in" }));
  const note = [reservation.occasion, reservation.notes]
    .filter(Boolean)
    .join(" · ");
  const meta = [
    translate("crm.reservations.party", {
      smart_count: reservation.party_size,
      _:
        reservation.party_size === 1
          ? "%{smart_count} guest"
          : "%{smart_count} guests",
    }),
    table
      ? translate("crm.reservations.table_label", {
          label: table.label,
          _: "Table %{label}",
        })
      : translate("crm.reservations.no_table", { _: "No table yet" }),
  ].join(" · ");

  const setStatus = (status: ReservationStatus) =>
    update(
      "reservations",
      { id: reservation.id, data: { status }, previousData: reservation },
      {
        onError: () =>
          notify("crm.reservations.update_failed", {
            type: "error",
            messageArgs: { _: "Could not update the reservation" },
          }),
      },
    );

  const statusLabel = (status: ReservationStatus) =>
    translate(`crm.reservations.status.${status}`, {
      _: defaultStatusLabels[status],
    });

  // Confirmed guests can be seated from a little before their time
  const canSeat =
    reservation.status === "confirmed" &&
    !isBefore(now, addMinutes(startsAt, -30)) &&
    isSameDay(startsAt, now);

  return (
    <li
      className={cn(
        "relative grid grid-cols-[52px_minmax(0,1fr)_auto] items-center gap-x-3 px-5 py-3 sm:grid-cols-[64px_minmax(0,1fr)_120px_auto] sm:gap-x-4",
        isPendingRow && "bg-brand-soft",
      )}
    >
      <Link
        to={`/reservations/${reservation.id}`}
        className="absolute inset-0 focus-visible:outline-2 focus-visible:outline-ring"
        aria-label={translate("crm.reservations.edit", {
          _: "Edit reservation",
        })}
      />
      <span
        className={cn(
          "font-display text-lg tabular-nums",
          done && "opacity-55",
        )}
      >
        {format(startsAt, "HH:mm")}
      </span>
      <div className={cn("min-w-0", done && "opacity-55")}>
        <p className="truncate font-semibold text-foreground">{guestName}</p>
        <p className="truncate text-sm text-muted-foreground sm:hidden">
          {meta}
        </p>
        {note && !done ? (
          <p className="truncate text-sm text-primary">{note}</p>
        ) : null}
      </div>
      <span
        className={cn(
          "hidden text-sm text-muted-foreground tabular-nums sm:block",
          done && "opacity-55",
        )}
      >
        {meta}
      </span>
      <div className="relative z-10 flex items-center justify-end gap-1">
        {isPendingRow ? (
          <Button
            variant="outline"
            disabled={isPending}
            onClick={() => setStatus("confirmed")}
            className="h-11 rounded-full border-primary/60 px-4 text-primary hover:bg-primary hover:text-primary-foreground sm:h-9"
          >
            {translate("crm.reservations.action.confirmed", {
              _: "Confirm",
            })}
          </Button>
        ) : canSeat ? (
          <Button
            variant="outline"
            disabled={isPending}
            onClick={() => setStatus("seated")}
            className="h-11 rounded-full px-4 sm:h-9"
          >
            {translate("crm.reservations.action.seated", { _: "Seat" })}
          </Button>
        ) : reservation.status === "seated" ? (
          <span className="inline-flex h-7 items-center rounded-full bg-foreground px-3 text-xs font-medium text-background">
            {statusLabel("seated")}
          </span>
        ) : reservation.status === "confirmed" ? (
          <span className="inline-flex items-center gap-1 text-sm text-muted-foreground">
            <Check className="size-3.5" aria-hidden />
            {statusLabel("confirmed")}
          </span>
        ) : (
          <span className="text-sm text-muted-foreground opacity-80">
            {statusLabel(reservation.status)}
          </span>
        )}
        <DropdownMenu>
          <DropdownMenuTrigger
            render={
              <Button
                variant="ghost"
                size="icon"
                className="size-11 rounded-full text-muted-foreground sm:size-9"
                aria-label={translate("crm.reservations.more_actions", {
                  _: "More actions",
                })}
              />
            }
          >
            <MoreHorizontal />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            {nextStatus[reservation.status] &&
            nextStatus[reservation.status] !== "confirmed" ? (
              <DropdownMenuItem
                onClick={() => setStatus(nextStatus[reservation.status]!)}
              >
                {translate(
                  `crm.reservations.action.${nextStatus[reservation.status]}`,
                  { _: defaultActionLabels[nextStatus[reservation.status]!] },
                )}
              </DropdownMenuItem>
            ) : null}
            <DropdownMenuItem
              render={<Link to={`/reservations/${reservation.id}`} />}
            >
              {translate("ra.action.edit")}
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            {done ? (
              <DropdownMenuItem onClick={() => setStatus("confirmed")}>
                {translate("crm.reservations.action.reopen", {
                  _: "Set back to confirmed",
                })}
              </DropdownMenuItem>
            ) : (
              <>
                <DropdownMenuItem onClick={() => setStatus("no_show")}>
                  {translate("crm.reservations.action.no_show", {
                    _: "Mark as no-show",
                  })}
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => setStatus("cancelled")}>
                  {translate("crm.reservations.action.cancelled", {
                    _: "Cancel reservation",
                  })}
                </DropdownMenuItem>
              </>
            )}
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </li>
  );
};

const defaultStatusLabels: Record<ReservationStatus, string> = {
  pending: "Waiting",
  confirmed: "Confirmed",
  seated: "Seated",
  completed: "Finished",
  cancelled: "Cancelled",
  no_show: "No-show",
};

const defaultActionLabels: Record<ReservationStatus, string> = {
  pending: "Set to waiting",
  confirmed: "Confirm",
  seated: "Seat",
  completed: "Finish",
  cancelled: "Cancel reservation",
  no_show: "Mark as no-show",
};

const EmptySchedule = ({
  filter,
  dayParam,
}: {
  filter: Filter;
  dayParam: string;
}) => {
  const translate = useTranslate();
  if (filter !== "all") {
    return (
      <p className="px-5 py-10 text-center text-sm text-muted-foreground">
        {filter === "pending"
          ? translate("crm.today.none_pending", {
              _: "Nothing is waiting for confirmation.",
            })
          : translate("crm.today.none_seated", {
              _: "No one is at a table right now.",
            })}
      </p>
    );
  }
  return (
    <div className="flex flex-col items-center gap-3 px-5 py-12 text-center">
      <h3 className="font-display text-xl">
        {translate("crm.reservations.empty_title", {
          _: "No reservations on this day",
        })}
      </h3>
      <p className="max-w-sm text-sm text-muted-foreground">
        {translate("crm.reservations.empty_text", {
          _: "Add bookings from the phone, Instagram or walk-ins and they'll show up here by service.",
        })}
      </p>
      <Link
        to={`/reservations/create?date=${dayParam}`}
        className={cn(
          buttonVariants({ variant: "outline" }),
          "h-11 rounded-full",
        )}
      >
        <Plus />
        {translate("crm.reservations.new", { _: "New reservation" })}
      </Link>
    </div>
  );
};

type TableState = {
  table: RestaurantTable;
  state: "free" | "occupied" | "soon";
  /** Start time of the next booking, for tables marked soon */
  time?: string;
};

/**
 * Today: who sits where now and which tables are held for a booking in
 * the next hour. Another day: which tables have any booking at all.
 */
const getTableStates = (
  tables: RestaurantTable[],
  reservations: Reservation[],
  now: Date,
  isToday: boolean,
): TableState[] =>
  tables.map((table) => {
    const forTable = reservations.filter(
      (r) =>
        r.table_id === table.id && activeReservationStatuses.includes(r.status),
    );
    if (!isToday) {
      const first = forTable[0];
      return first
        ? {
            table,
            state: "soon",
            time: format(new Date(first.starts_at), "HH:mm"),
          }
        : { table, state: "free" };
    }
    if (forTable.some((r) => r.status === "seated")) {
      return { table, state: "occupied" };
    }
    const next = forTable.find((r) => {
      const start = new Date(r.starts_at);
      return (
        isBefore(start, addMinutes(now, SOON_MINUTES)) &&
        isAfter(addMinutes(start, r.duration_minutes ?? 90), now)
      );
    });
    return next
      ? {
          table,
          state: "soon",
          time: format(new Date(next.starts_at), "HH:mm"),
        }
      : { table, state: "free" };
  });

const AsideCard = ({
  title,
  action,
  children,
}: {
  title: string;
  action?: ReactNode;
  children: ReactNode;
}) => (
  <section className="flex flex-col gap-4 rounded-xl bg-card p-5 shadow-card ring-1 ring-border">
    <div className="flex items-center justify-between gap-2">
      <h2 className="font-display text-lg font-medium">{title}</h2>
      {action}
    </div>
    {children}
  </section>
);

const TablePlan = ({
  states,
  isToday,
}: {
  states: TableState[];
  isToday: boolean;
}) => {
  const translate = useTranslate();
  if (states.length === 0) return null;
  return (
    <AsideCard
      title={
        isToday
          ? translate("crm.today.tables_now", { _: "Dining room now" })
          : translate("crm.today.tables_day", { _: "Dining room" })
      }
      action={
        <Link
          to="/restaurant_tables"
          className="inline-flex min-h-11 items-center gap-1 text-sm text-muted-foreground hover:text-foreground md:min-h-8"
        >
          {translate("crm.today.open_tables", { _: "Open" })}
          <ArrowRight className="size-3.5" aria-hidden />
        </Link>
      }
    >
      <ul className="grid grid-cols-4 gap-2">
        {states.map(({ table, state, time }) => (
          <li
            key={table.id}
            className={cn(
              "flex h-14 flex-col items-center justify-center rounded-lg text-sm font-semibold",
              state === "free" && "bg-card ring-1 ring-input",
              state === "occupied" && "bg-foreground text-background",
              state === "soon" && "bg-card text-primary ring-2 ring-primary",
            )}
          >
            {table.label}
            {time ? (
              <span className="text-[11px] font-medium tabular-nums">
                {time}
              </span>
            ) : null}
          </li>
        ))}
      </ul>
      <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
        <Legend className="bg-card ring-1 ring-input">
          {translate("crm.today.free", { _: "Free" })}
        </Legend>
        {isToday ? (
          <Legend className="bg-foreground">
            {translate("crm.today.occupied", { _: "Seated" })}
          </Legend>
        ) : null}
        <Legend className="bg-card ring-2 ring-primary">
          {isToday
            ? translate("crm.today.soon", { _: "Arriving within an hour" })
            : translate("crm.today.booked", { _: "Booked" })}
        </Legend>
      </div>
    </AsideCard>
  );
};

const Legend = ({
  className,
  children,
}: {
  className: string;
  children: ReactNode;
}) => (
  <span className="inline-flex items-center gap-1.5">
    <span className={cn("size-3 rounded-[4px]", className)} aria-hidden />
    {children}
  </span>
);

const WatchList = ({
  reservations,
  tablesById,
  contactsById,
  isToday,
}: {
  reservations: Reservation[];
  tablesById: Map<Identifier, RestaurantTable>;
  contactsById: Map<Identifier, Contact>;
  isToday: boolean;
}) => {
  const translate = useTranslate();
  const items = reservations
    .filter((r) => !isDone(r.status) && (r.occasion || r.notes))
    .slice(0, 4);
  if (items.length === 0) return null;
  return (
    <AsideCard
      title={
        isToday
          ? translate("crm.today.watch_today", { _: "Keep in mind today" })
          : translate("crm.today.watch_day", { _: "Keep in mind" })
      }
    >
      <ul className="flex flex-col gap-4">
        {items.map((r) => {
          const contact =
            r.contact_id != null ? contactsById.get(r.contact_id) : undefined;
          const table =
            r.table_id != null ? tablesById.get(r.table_id) : undefined;
          const name = contact
            ? `${contact.first_name} ${contact.last_name}`
            : (r.guest_name ?? "");
          return (
            <li key={r.id} className="flex gap-3">
              <span
                className="mt-2 size-1.5 shrink-0 rounded-full bg-primary"
                aria-hidden
              />
              <div className="min-w-0">
                <p className="font-medium">{r.occasion || r.notes}</p>
                <p className="text-sm text-muted-foreground">
                  {[
                    name,
                    format(new Date(r.starts_at), "HH:mm"),
                    table
                      ? translate("crm.reservations.table_label", {
                          label: table.label,
                          _: "Table %{label}",
                        })
                      : null,
                  ]
                    .filter(Boolean)
                    .join(" · ")}
                </p>
                {r.occasion && r.notes ? (
                  <p className="text-sm text-muted-foreground">{r.notes}</p>
                ) : null}
              </div>
            </li>
          );
        })}
      </ul>
    </AsideCard>
  );
};

const UpcomingEvents = ({ events }: { events: Deal[] }) => {
  const translate = useTranslate();
  const dateLocale = useDateFnsLocale();
  const businessType = useBusinessType();
  const upcoming = events
    .filter(
      (event) =>
        !event.archived_at &&
        event.stage !== "lost" &&
        event.stage !== "completed" &&
        event.expected_closing_date,
    )
    .slice(0, 3);
  return (
    <AsideCard
      title={translate("crm.today.upcoming_events", { _: "Upcoming events" })}
      action={
        <Link
          to="/deals"
          className="inline-flex min-h-11 items-center gap-1 text-sm text-muted-foreground hover:text-foreground md:min-h-8"
        >
          {translate("crm.today.see_all", { _: "See all" })}
          <ArrowRight className="size-3.5" aria-hidden />
        </Link>
      }
    >
      {upcoming.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          {translate("crm.today.no_events", {
            _: "No events coming up.",
          })}
        </p>
      ) : (
        <ul className="flex flex-col gap-3">
          {upcoming.map((event) => {
            const date = new Date(event.expected_closing_date ?? "");
            const stage = businessType.dealStages.find(
              (s) => s.value === event.stage,
            );
            return (
              <li key={event.id}>
                <Link
                  to={`/deals/${event.id}/show`}
                  className="-mx-2 flex items-center gap-3 rounded-lg px-2 py-1 hover:bg-muted"
                >
                  <span className="flex size-12 shrink-0 flex-col items-center justify-center rounded-lg bg-muted">
                    <span className="font-display text-lg leading-none">
                      {format(date, "d")}
                    </span>
                    <span className="text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
                      {format(date, "MMM", { locale: dateLocale }).replace(
                        ".",
                        "",
                      )}
                    </span>
                  </span>
                  <span className="min-w-0">
                    <span className="block truncate font-medium">
                      {event.name}
                    </span>
                    {stage ? (
                      <span className="block text-sm text-muted-foreground">
                        {translate(`crm.packs.stages.${stage.value}`, {
                          _: stage.label,
                        })}
                      </span>
                    ) : null}
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </AsideCard>
  );
};
