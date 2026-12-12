import { setHours } from "date-fns";
import { CreateBase, Form, useGetIdentity, useTranslate } from "ra-core";
import { useSearchParams } from "react-router";
import { Card, CardContent } from "@/components/ui/card";

import { ResponsivePage } from "../layout/ResponsivePage";
import { CancelButton } from "@/components/admin/cancel-button";
import { SaveButton } from "@/components/admin/form";

import { ReservationInputs } from "./ReservationInputs";
import {
  parseDateParam,
  reservationRedirect,
  validateReservation,
} from "./reservationOptions";

export const ReservationCreate = () => {
  const translate = useTranslate();
  const { identity } = useGetIdentity();
  const [searchParams] = useSearchParams();
  const day = parseDateParam(searchParams.get("date"));
  const contactId = searchParams.get("contact_id");

  return (
    <CreateBase redirect={reservationRedirect}>
      <ResponsivePage
        title={translate("crm.reservations.new", { _: "New reservation" })}
        backTo="/reservations"
      >
        <div className="max-w-3xl md:mt-2">
          <h1 className="mb-4 hidden text-2xl font-semibold md:block">
            {translate("crm.reservations.new", { _: "New reservation" })}
          </h1>
          <Form
            validate={validateReservation}
            defaultValues={{
              starts_at: setHours(day, 19).toISOString(),
              party_size: 2,
              duration_minutes: 90,
              status: "confirmed",
              source: "phone",
              contact_id: contactId ? Number(contactId) : undefined,
              sales_id: identity?.id,
            }}
          >
            <Card>
              <CardContent>
                <ReservationInputs />
                <div
                  role="toolbar"
                  className="sticky flex pt-4 pb-4 md:pb-0 bottom-14 md:bottom-0 bg-linear-to-b from-transparent to-card to-10% flex-row justify-end gap-2"
                >
                  <CancelButton />
                  <SaveButton
                    label={translate("crm.reservations.create", {
                      _: "Save reservation",
                    })}
                  />
                </div>
              </CardContent>
            </Card>
          </Form>
        </div>
      </ResponsivePage>
    </CreateBase>
  );
};
