import { useTranslate } from "ra-core";
import { cn } from "@/lib/utils";

import type { ReservationStatus } from "../types";
import { getReservationStatus } from "./reservationOptions";

export const ReservationStatusBadge = ({
  status,
  className,
}: {
  status: ReservationStatus;
  className?: string;
}) => {
  const translate = useTranslate();
  const option = getReservationStatus(status);
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium",
        option.className,
        className,
      )}
    >
      {translate(`crm.reservations.status.${option.id}`, { _: option.name })}
    </span>
  );
};
