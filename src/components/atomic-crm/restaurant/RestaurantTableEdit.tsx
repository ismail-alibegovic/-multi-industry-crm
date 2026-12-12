import { EditBase, Form, useTranslate } from "ra-core";
import { DeleteButton } from "@/components/admin/delete-button";
import { Card, CardContent } from "@/components/ui/card";

import { FormToolbar } from "../layout/FormToolbar";
import { RestaurantTableInputs } from "./RestaurantTableInputs";

export const RestaurantTableEdit = () => {
  const translate = useTranslate();
  return (
    <EditBase actions={false} redirect="list" mutationMode="pessimistic">
      <div className="mt-2 max-w-2xl">
        <div className="mb-4 flex items-center justify-between">
          <h1 className="text-2xl font-semibold">
            {translate("crm.tables.edit", { _: "Edit table" })}
          </h1>
          <DeleteButton />
        </div>
        <Form>
          <Card>
            <CardContent>
              <RestaurantTableInputs />
              <FormToolbar />
            </CardContent>
          </Card>
        </Form>
      </div>
    </EditBase>
  );
};
