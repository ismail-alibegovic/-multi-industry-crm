import { useTranslate } from "ra-core";

import { ResponsivePage } from "../layout/ResponsivePage";
import { RestaurantToday } from "./RestaurantToday";

/**
 * Reservations have no page of their own: the list is the day board on
 * the home screen. This route keeps old links and "back to the day"
 * redirects working.
 */
export const ReservationList = () => {
  const translate = useTranslate();
  return (
    <ResponsivePage title={translate("crm.today.nav", { _: "Today" })}>
      <RestaurantToday />
    </ResponsivePage>
  );
};
