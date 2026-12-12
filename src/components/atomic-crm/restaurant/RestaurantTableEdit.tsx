import { EditBase, Form, useTranslate } from "ra-core";
import { DeleteButton } from "@/components/admin/delete-button";
import { Card, CardContent } from "@/components/ui/card";

import { ResponsivePage } from "../layout/ResponsivePage";

import { FormToolbar } from "../layout/FormToolbar";
import { RestaurantTableInputs } from "./RestaurantTableInputs";

export const RestaurantTableEdit = () => {
  const translate = useTranslate();
  return (
    <EditBase actions={false} redirect="list" mutationMode="pessimistic">
      <ResponsivePage
        title={translate("crm.tables.edit", { _: "Edit table" })}
        backTo="/restaurant_tables"
      >
        <div className="max-w-2xl md:mt-2">
          <div className="mb-4 flex items-center justify-end md:justify-between">
            <h1 className="hidden text-2xl font-semibold md:block">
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
      </ResponsivePage>
    </EditBase>
  );
};
