import { CreateBase, Form, useTranslate } from "ra-core";
import { Card, CardContent } from "@/components/ui/card";

import { FormToolbar } from "../layout/FormToolbar";
import { RestaurantTableInputs } from "./RestaurantTableInputs";

export const RestaurantTableCreate = () => {
  const translate = useTranslate();
  return (
    <CreateBase redirect="list">
      <div className="mt-2 max-w-2xl">
        <h1 className="mb-4 text-2xl font-semibold">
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
    </CreateBase>
  );
};
