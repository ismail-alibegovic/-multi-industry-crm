import { EditBase, Form, useTranslate } from "ra-core";
import { DeleteButton } from "@/components/admin/delete-button";
import { Card, CardContent } from "@/components/ui/card";

import { ResponsivePage } from "../layout/ResponsivePage";

import { FormToolbar } from "../layout/FormToolbar";
import { ReservationInputs } from "./ReservationInputs";
import { reservationRedirect, validateReservation } from "./reservationOptions";

export const ReservationEdit = () => {
  const translate = useTranslate();
  return (
    <EditBase
      actions={false}
      redirect={reservationRedirect}
      mutationMode="pessimistic"
    >
      <ResponsivePage
        title={translate("crm.reservations.edit", { _: "Edit reservation" })}
        backTo="/reservations"
      >
        <div className="max-w-3xl md:mt-2">
          <div className="mb-4 flex items-center justify-end md:justify-between">
            <h1 className="hidden text-2xl font-semibold md:block">
              {translate("crm.reservations.edit", { _: "Edit reservation" })}
            </h1>
            <DeleteButton redirect={reservationRedirect} />
          </div>
          <Form validate={validateReservation}>
            <Card>
              <CardContent>
                <ReservationInputs />
                <FormToolbar />
              </CardContent>
            </Card>
          </Form>
        </div>
      </ResponsivePage>
    </EditBase>
  );
};
