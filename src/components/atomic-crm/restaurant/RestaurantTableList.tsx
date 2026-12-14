import { format } from "date-fns";
import { Circle, Plus, RectangleHorizontal, Square, Users } from "lucide-react";
import {
  useCreate,
  useGetList,
  useNotify,
  useTranslate,
  type Identifier,
} from "ra-core";
import { useMemo, useState, type FormEvent } from "react";
import { Link } from "react-router";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

import { ResponsivePage } from "../layout/ResponsivePage";

import type { DiningArea, Reservation, RestaurantTable } from "../types";
import { activeReservationStatuses, getDayFilter } from "./reservationOptions";

const shapeIcons = {
  square: Square,
  round: Circle,
  rectangle: RectangleHorizontal,
};

/**
 * The floor: tables grouped by dining area, each showing today's
 * next booking, so the host sees at a glance what is free.
 */
export const RestaurantTableList = () => {
  const translate = useTranslate();
  const today = new Date();
  const { data: areas = [], isPending: areasPending } = useGetList<DiningArea>(
    "dining_areas",
    {
      pagination: { page: 1, perPage: 100 },
      sort: { field: "position", order: "ASC" },
    },
  );
  const { data: tables = [], isPending: tablesPending } =
    useGetList<RestaurantTable>("restaurant_tables", {
      pagination: { page: 1, perPage: 500 },
      sort: { field: "label", order: "ASC" },
    });
  const { data: reservations = [] } = useGetList<Reservation>("reservations", {
    filter: getDayFilter(today),
    pagination: { page: 1, perPage: 500 },
    sort: { field: "starts_at", order: "ASC" },
  });

  const bookingsByTable = useMemo(() => {
    const map = new Map<Identifier, Reservation[]>();
    reservations
      .filter((r) => activeReservationStatuses.includes(r.status))
      .forEach((r) => {
        if (r.table_id == null) return;
        map.set(r.table_id, [...(map.get(r.table_id) ?? []), r]);
      });
    return map;
  }, [reservations]);

  const groups = [
    ...areas.map((area) => ({
      id: area.id as Identifier | null,
      name: area.name,
      tables: tables.filter((table) => table.dining_area_id === area.id),
    })),
    {
      id: null,
      name: translate("crm.tables.no_area", { _: "Other tables" }),
      tables: tables.filter(
        (table) =>
          table.dining_area_id == null ||
          !areas.some((area) => area.id === table.dining_area_id),
      ),
    },
  ].filter((group) => group.id !== null || group.tables.length > 0);

  const totalSeats = tables
    .filter((table) => table.is_active)
    .reduce((sum, table) => sum + table.seats, 0);

  return (
    <ResponsivePage
      title={translate("crm.packs.restaurant.nav.tables", {
        _: "Dining room",
      })}
    >
      <div className="flex flex-col gap-6 md:mt-4">
        <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <div>
            <h1 className="hidden font-display text-[40px] leading-tight font-medium tracking-tight md:block">
              {translate("crm.packs.restaurant.nav.tables", {
                _: "Dining room",
              })}
            </h1>
            <p className="text-[15px] text-muted-foreground">
              {translate("crm.tables.summary", {
                _: `${tables.length} tables, ${totalSeats} seats. Bookings shown for today.`,
                tables: translate("crm.tables.tables_count", {
                  smart_count: tables.length,
                  _: `${tables.length} tables`,
                }),
                seats: translate("crm.tables.seats_count", {
                  smart_count: totalSeats,
                  _: `${totalSeats} seats`,
                }),
              })}
            </p>
          </div>
          <Link
            to="/restaurant_tables/create"
            className={cn(
              buttonVariants({ size: "lg" }),
              "h-11 w-full rounded-full px-5 md:w-auto",
            )}
          >
            <Plus />
            {translate("crm.tables.new", { _: "New table" })}
          </Link>
        </div>

        {areasPending || tablesPending ? (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            {Array.from({ length: 8 }).map((_, index) => (
              <Skeleton key={index} className="h-28" />
            ))}
          </div>
        ) : (
          groups.map((group) => (
            <section
              key={group.id ?? "none"}
              className="flex flex-col gap-4 rounded-xl bg-card p-5 shadow-card ring-1 ring-border"
            >
              <h2 className="font-display text-xl font-medium">{group.name}</h2>
              {group.tables.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  {translate("crm.tables.area_empty", {
                    _: "No tables in this area yet.",
                  })}
                </p>
              ) : (
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
                  {group.tables.map((table) => (
                    <TableTile
                      key={table.id}
                      table={table}
                      bookings={bookingsByTable.get(table.id) ?? []}
                    />
                  ))}
                </div>
              )}
            </section>
          ))
        )}

        <AddDiningArea nextPosition={areas.length} />
      </div>
    </ResponsivePage>
  );
};

const TableTile = ({
  table,
  bookings,
}: {
  table: RestaurantTable;
  bookings: Reservation[];
}) => {
  const translate = useTranslate();
  const ShapeIcon = shapeIcons[table.shape] ?? Square;
  const now = Date.now();
  const seated = bookings.find((booking) => booking.status === "seated");
  const next = bookings.find(
    (booking) =>
      booking.status !== "seated" &&
      new Date(booking.starts_at).getTime() >= now,
  );
  const state = !table.is_active ? "inactive" : seated ? "seated" : "free";

  return (
    <Link
      to={`/restaurant_tables/${table.id}`}
      className={cn(
        "group rounded-lg bg-card p-4 ring-1 ring-input transition-colors hover:ring-foreground/40 focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
        state === "seated" && "bg-foreground text-background ring-foreground",
        state === "inactive" && "opacity-50",
      )}
    >
      <div className="flex items-start justify-between">
        <span className="font-display text-xl">{table.label}</span>
        <ShapeIcon className="h-4 w-4 opacity-60" aria-hidden />
      </div>
      <p className="mt-1 inline-flex items-center gap-1 text-sm opacity-70">
        <Users className="h-3.5 w-3.5" aria-hidden />
        {translate("crm.tables.seats", {
          _: `${table.seats} seats`,
          smart_count: table.seats,
        })}
      </p>
      <p
        className={cn(
          "mt-3 text-sm",
          state === "seated" ? "opacity-80" : "text-muted-foreground",
        )}
      >
        {state === "inactive"
          ? translate("crm.tables.inactive", { _: "Not taking bookings" })
          : seated
            ? translate("crm.tables.seated", { _: "Guests seated" })
            : next
              ? translate("crm.tables.next_booking", {
                  _: `Next: ${format(new Date(next.starts_at), "HH:mm")} · ${next.party_size} guests`,
                  time: format(new Date(next.starts_at), "HH:mm"),
                  count: translate("crm.reservations.party", {
                    smart_count: next.party_size,
                    _: `${next.party_size} guests`,
                  }),
                })
              : translate("crm.tables.free_today", {
                  _: "Free for the rest of today",
                })}
      </p>
    </Link>
  );
};

const AddDiningArea = ({ nextPosition }: { nextPosition: number }) => {
  const translate = useTranslate();
  const notify = useNotify();
  const [name, setName] = useState("");
  const [create, { isPending }] = useCreate();

  const onSubmit = (event: FormEvent) => {
    event.preventDefault();
    if (!name.trim()) return;
    create(
      "dining_areas",
      { data: { name: name.trim(), position: nextPosition } },
      {
        onSuccess: () => setName(""),
        onError: () =>
          notify("crm.tables.area_failed", {
            type: "error",
            messageArgs: { _: "Could not add the dining area" },
          }),
      },
    );
  };

  return (
    <Card className="border-dashed">
      <CardContent>
        <form
          onSubmit={onSubmit}
          className="flex flex-col gap-2 sm:flex-row sm:items-center"
        >
          <label htmlFor="new-dining-area" className="text-sm font-medium">
            {translate("crm.tables.add_area", { _: "Add a dining area" })}
          </label>
          <Input
            id="new-dining-area"
            value={name}
            onChange={(event) => setName(event.target.value)}
            placeholder={translate("crm.tables.area_placeholder", {
              _: "Terrace, bar, private room…",
            })}
            className="sm:max-w-xs"
          />
          <Button
            type="submit"
            variant="outline"
            disabled={!name.trim() || isPending}
          >
            {translate("ra.action.add", { _: "Add" })}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
};
