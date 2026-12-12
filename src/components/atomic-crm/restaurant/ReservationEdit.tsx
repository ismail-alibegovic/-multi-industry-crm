import { EditBase, Form, useTranslate } from "ra-core";
import { DeleteButton } from "@/components/admin/delete-button";
import { Card, CardContent } from "@/components/ui/card";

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
      <div className="mt-2 max-w-3xl">
        <div className="mb-4 flex items-center justify-between">
          <h1 className="text-2xl font-semibold">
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
    </EditBase>
  );
};
