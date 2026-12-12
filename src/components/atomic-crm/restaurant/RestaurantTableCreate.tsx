import { CreateBase, Form, useTranslate } from "ra-core";
import { Card, CardContent } from "@/components/ui/card";

import { ResponsivePage } from "../layout/ResponsivePage";

import { FormToolbar } from "../layout/FormToolbar";
import { RestaurantTableInputs } from "./RestaurantTableInputs";

export const RestaurantTableCreate = () => {
  const translate = useTranslate();
  return (
    <CreateBase redirect="list">
      <ResponsivePage
        title={translate("crm.tables.new", { _: "New table" })}
        backTo="/restaurant_tables"
      >
        <div className="max-w-2xl md:mt-2">
          <h1 className="mb-4 hidden text-2xl font-semibold md:block">
            {translate("crm.tables.new", { _: "New table" })}
          </h1>
          <Form defaultValues={{ seats: 4, shape: "square", is_active: true }}>
            <Card>
              <CardContent>
                <RestaurantTableInputs />
                <FormToolbar />
              </CardContent>
            </Card>
          </Form>
        </div>
      </ResponsivePage>
    </CreateBase>
  );
};
