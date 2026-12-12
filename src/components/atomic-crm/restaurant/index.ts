import type { Reservation, RestaurantTable } from "../types";
import { ReservationCreate } from "./ReservationCreate";
import { ReservationEdit } from "./ReservationEdit";
import { ReservationList } from "./ReservationList";
import { RestaurantTableCreate } from "./RestaurantTableCreate";
import { RestaurantTableEdit } from "./RestaurantTableEdit";
import { RestaurantTableList } from "./RestaurantTableList";

export const reservations = {
  list: ReservationList,
  create: ReservationCreate,
  edit: ReservationEdit,
  recordRepresentation: (record: Reservation) =>
    record.guest_name ?? `#${record.id}`,
};

export const restaurantTables = {
  list: RestaurantTableList,
  create: RestaurantTableCreate,
  edit: RestaurantTableEdit,
  recordRepresentation: (record: RestaurantTable) => record.label,
};
