import { addDays, addMinutes, format, isToday } from "date-fns";
import {
  CalendarClock,
  ChevronLeft,
  ChevronRight,
  Clock,
  MessageSquareText,
  MoreHorizontal,
  Phone,
  Plus,
  Sparkles,
  Sun,
  Moon,
  Users,
  LayoutGrid,
} from "lucide-react";
import {
  useGetList,
  useGetMany,
  useNotify,
  useTranslate,
  useUpdate,
  type Identifier,
} from "ra-core";
import { useMemo } from "react";
import { Link, useSearchParams } from "react-router";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

import { ResponsivePage } from "../layout/ResponsivePage";

import { useBusinessTerms } from "../packs/useOrganization";
import type {
  Contact,
  Reservation,
  ReservationStatus,
  RestaurantTable,
} from "../types";
import { ReservationStatusBadge } from "./ReservationStatusBadge";
import {
  activeReservationStatuses,
  getDayFilter,
  getService,
  parseDateParam,
  reservationSourceOptions,
  toDateParam,
} from "./reservationOptions";

/**
 * The host stand: one day of reservations, split into lunch and dinner,
 * with one-tap status changes (confirm, seat, finish).
 */
export const ReservationList = () => {
  const translate = useTranslate();
  const [searchParams, setSearchParams] = useSearchParams();
  const day = parseDateParam(searchParams.get("date"));
  const dayParam = toDateParam(day);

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
      pagination: { page: 1, perPage: 500 },
      sort: { field: "label", order: "ASC" },
    },
  );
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

  const active = reservations.filter((reservation) =>
    activeReservationStatuses.includes(reservation.status),
  );
  const stats = {
    bookings: active.length,
    covers: active.reduce((sum, r) => sum + (r.party_size ?? 0), 0),
    pending: reservations.filter((r) => r.status === "pending").length,
    seated: reservations.filter((r) => r.status === "seated").length,
  };

  const lunch = reservations.filter((r) => getService(r.starts_at) === "lunch");
  const dinner = reservations.filter(
    (r) => getService(r.starts_at) === "dinner",
  );

  const goTo = (date: Date) => setSearchParams({ date: toDateParam(date) });

  return (
    <ResponsivePage
      title={translate("resources.reservations.name", {
        smart_count: 2,
        _: "Reservations",
      })}
    >
      <div className="flex flex-col gap-6 md:mt-4">
        <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <div>
            <p className="text-sm text-muted-foreground">
              {isToday(day)
                ? translate("crm.reservations.today", { _: "Today" })
                : format(day, "yyyy")}
            </p>
            <h2 className="text-2xl font-semibold tracking-tight">
              {format(day, "EEEE, d MMMM")}
            </h2>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center rounded-lg border bg-card">
              <Button
                variant="ghost"
                size="icon"
                onClick={() => goTo(addDays(day, -1))}
                aria-label={translate("crm.reservations.previous_day", {
                  _: "Previous day",
                })}
              >
                <ChevronLeft />
              </Button>
              <Button
                variant="ghost"
                onClick={() => goTo(new Date())}
                disabled={isToday(day)}
              >
                {translate("crm.reservations.today", { _: "Today" })}
              </Button>
              <Button
                variant="ghost"
                size="icon"
                onClick={() => goTo(addDays(day, 1))}
                aria-label={translate("crm.reservations.next_day", {
                  _: "Next day",
                })}
              >
                <ChevronRight />
              </Button>
            </div>
            <input
              type="date"
              value={dayParam}
              onChange={(event) =>
                event.target.value &&
                setSearchParams({ date: event.target.value })
              }
              aria-label={translate("crm.reservations.pick_date", {
                _: "Pick a date",
              })}
              className="h-9 min-w-0 flex-1 rounded-lg border bg-card px-3 text-sm sm:flex-none"
            />
            <Link
              to="/restaurant_tables"
              className={cn(
                buttonVariants({ variant: "outline" }),
                "md:hidden",
              )}
            >
              <LayoutGrid />
              {translate("resources.restaurant_tables.name", {
                smart_count: 2,
                _: "Tables",
              })}
            </Link>
            <Link
              to={`/reservations/create?date=${dayParam}`}
              className={cn(buttonVariants({}), "flex-1 sm:flex-none")}
            >
              <Plus />
              {translate("crm.reservations.new", { _: "New reservation" })}
            </Link>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
          <StatCard
            label={translate("crm.reservations.stats.bookings", {
              _: "Bookings",
            })}
            value={stats.bookings}
            icon={CalendarClock}
          />
          <StatCard
            label={translate("crm.reservations.stats.covers", { _: "Covers" })}
            value={stats.covers}
            icon={Users}
          />
          <StatCard
            label={translate("crm.reservations.stats.pending", {
              _: "To confirm",
            })}
            value={stats.pending}
            icon={Clock}
            highlight={stats.pending > 0}
          />
          <StatCard
            label={translate("crm.reservations.stats.seated", {
              _: "Seated now",
            })}
            value={stats.seated}
            icon={LayoutGrid}
          />
        </div>

        {isPending ? (
          <div className="flex flex-col gap-3">
            <Skeleton className="h-20 w-full" />
            <Skeleton className="h-20 w-full" />
            <Skeleton className="h-20 w-full" />
          </div>
        ) : reservations.length === 0 ? (
          <EmptyDay dayParam={dayParam} />
        ) : (
          <>
            <ServiceSection
              title={translate("crm.reservations.lunch", { _: "Lunch" })}
              icon={Sun}
              reservations={lunch}
              tablesById={tablesById}
              contactsById={contactsById}
            />
            <ServiceSection
              title={translate("crm.reservations.dinner", { _: "Dinner" })}
              icon={Moon}
              reservations={dinner}
              tablesById={tablesById}
              contactsById={contactsById}
            />
          </>
        )}
      </div>
    </ResponsivePage>
  );
};

export const StatCard = ({
  label,
  value,
  icon: Icon,
  highlight,
}: {
  label: string;
  value: number;
  icon: typeof Users;
  highlight?: boolean;
}) => (
  <Card className={cn("py-3 md:py-4", highlight && "border-amber-300")}>
    <CardContent className="flex items-center justify-between px-4 md:px-6">
      <div className="min-w-0">
        <p className="truncate text-sm text-muted-foreground">{label}</p>
        <p className="text-2xl font-semibold tabular-nums">{value}</p>
      </div>
      <Icon className="h-5 w-5 text-muted-foreground" aria-hidden />
    </CardContent>
  </Card>
);

const ServiceSection = ({
  title,
  icon: Icon,
  reservations,
  tablesById,
  contactsById,
}: {
  title: string;
  icon: typeof Sun;
  reservations: Reservation[];
  tablesById: Map<Identifier, RestaurantTable>;
  contactsById: Map<Identifier, Contact>;
}) => {
  const translate = useTranslate();
  if (reservations.length === 0) return null;
  const covers = reservations
    .filter((r) => activeReservationStatuses.includes(r.status))
    .reduce((sum, r) => sum + r.party_size, 0);
  return (
    <section className="flex flex-col gap-2">
      <h2 className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
        <Icon className="h-4 w-4" aria-hidden />
        {title}
        <span className="font-normal">
          ·{" "}
          {translate("crm.reservations.covers_count", {
            _: `${covers} covers`,
            smart_count: covers,
          })}
        </span>
      </h2>
      <Card className="py-0">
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
      </Card>
    </section>
  );
};

const nextStep: Partial<
  Record<ReservationStatus, { status: ReservationStatus; label: string }>
> = {
  pending: { status: "confirmed", label: "Confirm" },
  confirmed: { status: "seated", label: "Seat" },
  seated: { status: "completed", label: "Finish" },
};

export const ReservationRow = ({
  reservation,
  table,
  contact,
}: {
  reservation: Reservation;
  table?: RestaurantTable;
  contact?: Contact;
}) => {
  const translate = useTranslate();
  const notify = useNotify();
  const terms = useBusinessTerms();
  const [update, { isPending }] = useUpdate();
  const startsAt = new Date(reservation.starts_at);
  const endsAt = addMinutes(startsAt, reservation.duration_minutes ?? 90);
  const isInactive = !activeReservationStatuses.includes(reservation.status);
  const guestName = contact
    ? `${contact.first_name} ${contact.last_name}`
    : (reservation.guest_name ??
      translate("crm.reservations.walk_in", { _: "Walk-in" }));
  const source = reservationSourceOptions.find(
    (option) => option.id === reservation.source,
  );
  const step = nextStep[reservation.status];

  const setStatus = (status: ReservationStatus) =>
    update(
      "reservations",
      {
        id: reservation.id,
        data: { status },
        previousData: reservation,
      },
      {
        onError: () =>
          notify("crm.reservations.update_failed", {
            type: "error",
            messageArgs: { _: "Could not update the reservation" },
          }),
      },
    );

  return (
    <li
      className={cn(
        "grid grid-cols-[auto_1fr] gap-x-4 gap-y-3 p-4 sm:flex sm:flex-row sm:items-center",
        isInactive && "opacity-60",
      )}
    >
      <div className="flex shrink-0 flex-col sm:w-24">
        <span className="text-lg font-semibold tabular-nums">
          {format(startsAt, "HH:mm")}
        </span>
        <span className="text-xs text-muted-foreground tabular-nums">
          {translate("crm.reservations.until", {
            _: `until ${format(endsAt, "HH:mm")}`,
            time: format(endsAt, "HH:mm"),
          })}
        </span>
      </div>

      <div className="col-span-2 row-start-2 flex min-w-0 flex-1 flex-col gap-1 sm:col-span-1 sm:row-start-auto">
        <div className="flex flex-wrap items-center gap-2">
          {contact ? (
            <Link
              to={`/contacts/${contact.id}/show`}
              className="font-medium hover:underline"
            >
              {guestName}
            </Link>
          ) : (
            <span className="font-medium">{guestName}</span>
          )}
          {contact ? (
            <span className="rounded-full bg-secondary px-2 py-0.5 text-xs text-secondary-foreground">
              {translate("crm.reservations.in_guest_book", {
                _: `In ${terms.contacts.toLowerCase()}`,
              })}
            </span>
          ) : null}
          {reservation.occasion ? (
            <span className="inline-flex items-center gap-1 rounded-full bg-violet-100 px-2 py-0.5 text-xs text-violet-800 dark:bg-violet-950 dark:text-violet-300">
              <Sparkles className="h-3 w-3" aria-hidden />
              {reservation.occasion}
            </span>
          ) : null}
        </div>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted-foreground">
          <span className="inline-flex items-center gap-1">
            <Users className="h-3.5 w-3.5" aria-hidden />
            {translate("crm.reservations.party", {
              _: `${reservation.party_size} guests`,
              smart_count: reservation.party_size,
            })}
          </span>
          <span className="inline-flex items-center gap-1">
            <LayoutGrid className="h-3.5 w-3.5" aria-hidden />
            {table
              ? table.label
              : translate("crm.reservations.no_table", { _: "No table yet" })}
          </span>
          {reservation.guest_phone ? (
            <a
              href={`tel:${reservation.guest_phone}`}
              className="inline-flex items-center gap-1 hover:underline"
            >
              <Phone className="h-3.5 w-3.5" aria-hidden />
              {reservation.guest_phone}
            </a>
          ) : null}
          {source ? <span>{source.name}</span> : null}
        </div>
        {reservation.notes ? (
          <p className="flex items-start gap-1 text-sm">
            <MessageSquareText
              className="mt-0.5 h-3.5 w-3.5 shrink-0 text-muted-foreground"
              aria-hidden
            />
            {reservation.notes}
          </p>
        ) : null}
      </div>

      <div className="col-start-2 row-start-1 flex items-center justify-end gap-2 sm:col-start-auto sm:row-start-auto">
        <ReservationStatusBadge status={reservation.status} />
        {step ? (
          <Button
            size="sm"
            variant="outline"
            disabled={isPending}
            onClick={() => setStatus(step.status)}
          >
            {translate(`crm.reservations.action.${step.status}`, {
              _: step.label,
            })}
          </Button>
        ) : null}
        <DropdownMenu>
          <DropdownMenuTrigger
            render={
              <Button
                variant="ghost"
                size="icon-sm"
                aria-label={translate("crm.reservations.more_actions", {
                  _: "More actions",
                })}
              />
            }
          >
            <MoreHorizontal />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem
              render={<Link to={`/reservations/${reservation.id}`} />}
            >
              {translate("ra.action.edit")}
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            {reservation.status !== "no_show" ? (
              <DropdownMenuItem onClick={() => setStatus("no_show")}>
                {translate("crm.reservations.action.no_show", {
                  _: "Mark as no-show",
                })}
              </DropdownMenuItem>
            ) : null}
            {reservation.status !== "cancelled" ? (
              <DropdownMenuItem onClick={() => setStatus("cancelled")}>
                {translate("crm.reservations.action.cancelled", {
                  _: "Cancel reservation",
                })}
              </DropdownMenuItem>
            ) : null}
            {isInactive ? (
              <DropdownMenuItem onClick={() => setStatus("confirmed")}>
                {translate("crm.reservations.action.reopen", {
                  _: "Set back to confirmed",
                })}
              </DropdownMenuItem>
            ) : null}
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </li>
  );
};

const EmptyDay = ({ dayParam }: { dayParam: string }) => {
  const translate = useTranslate();
  return (
    <Card>
      <CardContent className="flex flex-col items-center gap-3 py-12 text-center">
        <span className="inline-flex h-12 w-12 items-center justify-center rounded-full bg-secondary">
          <CalendarClock className="h-6 w-6" aria-hidden />
        </span>
        <h2 className="text-lg font-medium">
          {translate("crm.reservations.empty_title", {
            _: "No reservations on this day",
          })}
        </h2>
        <p className="max-w-sm text-sm text-muted-foreground">
          {translate("crm.reservations.empty_text", {
            _: "Add bookings from the phone, Instagram or walk-ins and they'll show up here by service.",
          })}
        </p>
        <Link
          to={`/reservations/create?date=${dayParam}`}
          className={buttonVariants({ variant: "outline" })}
        >
          <Plus />
          {translate("crm.reservations.new", { _: "New reservation" })}
        </Link>
      </CardContent>
    </Card>
  );
};
