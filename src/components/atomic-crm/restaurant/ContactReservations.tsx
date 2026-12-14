import { format } from "date-fns";
import { CalendarClock, Plus } from "lucide-react";
import { useGetList, useTranslate, type Identifier } from "ra-core";
import { Link } from "react-router";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

import { useBusinessType } from "../packs/useOrganization";
import type { Reservation } from "../types";
import { ReservationStatusBadge } from "./ReservationStatusBadge";
import { toDateParam } from "./reservationOptions";
import { useDateFnsLocale } from "../misc/useDateFnsLocale";

/**
 * Visit history for a guest: count of visits, no-shows, and the
 * latest reservations. Only shown when the restaurant module is on.
 */
export const ContactReservations = ({
  contactId,
}: {
  contactId: Identifier;
}) => {
  const businessType = useBusinessType();
  if (businessType.id !== "restaurant") return null;
  return <ContactReservationsContent contactId={contactId} />;
};

const ContactReservationsContent = ({
  contactId,
}: {
  contactId: Identifier;
}) => {
  const translate = useTranslate();
  const dateFnsLocale = useDateFnsLocale();
  const { data: reservations = [], isPending } = useGetList<Reservation>(
    "reservations",
    {
      filter: { contact_id: contactId },
      sort: { field: "starts_at", order: "DESC" },
      pagination: { page: 1, perPage: 50 },
    },
  );
  if (isPending) return null;

  const visits = reservations.filter((r) => r.status === "completed").length;
  const noShows = reservations.filter((r) => r.status === "no_show").length;
  const now = Date.now();
  const upcoming = reservations
    .filter(
      (r) =>
        new Date(r.starts_at).getTime() >= now &&
        ["pending", "confirmed"].includes(r.status),
    )
    .reverse();
  const latest = reservations.slice(0, 5);

  return (
    <Card className="mt-4">
      <CardContent className="flex flex-col gap-4">
        <div className="flex items-center justify-between">
          <h3 className="flex items-center gap-2 text-base font-medium">
            <CalendarClock className="h-4 w-4" aria-hidden />
            {translate("resources.reservations.name", {
              smart_count: 2,
              _: "Reservations",
            })}
          </h3>
          <Link
            to={`/reservations/create?contact_id=${contactId}&date=${toDateParam(new Date())}`}
            className={buttonVariants({ variant: "outline", size: "sm" })}
          >
            <Plus />
            {translate("crm.reservations.book", { _: "Book a table" })}
          </Link>
        </div>

        <dl className="grid grid-cols-3 gap-3 text-center">
          <div className="rounded-lg bg-secondary/60 p-3">
            <dt className="text-xs text-muted-foreground">
              {translate("crm.reservations.visits", { _: "Visits" })}
            </dt>
            <dd className="text-xl font-semibold tabular-nums">{visits}</dd>
          </div>
          <div className="rounded-lg bg-secondary/60 p-3">
            <dt className="text-xs text-muted-foreground">
              {translate("crm.reservations.upcoming", { _: "Upcoming" })}
            </dt>
            <dd className="text-xl font-semibold tabular-nums">
              {upcoming.length}
            </dd>
          </div>
          <div className="rounded-lg bg-secondary/60 p-3">
            <dt className="text-xs text-muted-foreground">
              {translate("crm.reservations.no_shows", { _: "No-shows" })}
            </dt>
            <dd className="text-xl font-semibold tabular-nums">{noShows}</dd>
          </div>
        </dl>

        {latest.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            {translate("crm.reservations.none_for_guest", {
              _: "No reservations yet.",
            })}
          </p>
        ) : (
          <ul className="divide-y text-sm">
            {latest.map((reservation) => (
              <li
                key={reservation.id}
                className="flex items-center justify-between gap-2 py-2"
              >
                <Link
                  to={`/reservations?date=${toDateParam(reservation.starts_at)}`}
                  className="hover:underline"
                >
                  {format(
                    new Date(reservation.starts_at),
                    "EEE, d. MMM yyyy, HH:mm",
                    { locale: dateFnsLocale },
                  )}
                  <span className="text-muted-foreground">
                    {" · "}
                    {translate("crm.reservations.party", {
                      _: `${reservation.party_size} guests`,
                      smart_count: reservation.party_size,
                    })}
                    {reservation.occasion ? ` · ${reservation.occasion}` : ""}
                  </span>
                </Link>
                <ReservationStatusBadge status={reservation.status} />
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
};
