import { required, useTranslate } from "ra-core";
import { BooleanInput } from "@/components/admin/boolean-input";
import { NumberInput } from "@/components/admin/number-input";
import { ReferenceInput } from "@/components/admin/reference-input";
import { SelectInput } from "@/components/admin/select-input";
import { TextInput } from "@/components/admin/text-input";

import { tableShapeOptions } from "./reservationOptions";

export const RestaurantTableInputs = () => {
  const translate = useTranslate();
  return (
    <div className="grid gap-4 md:grid-cols-2">
      <TextInput source="label" validate={required()} helperText={false} />
      <NumberInput
        source="seats"
        min={1}
        max={100}
        validate={required()}
        helperText={false}
      />
      <ReferenceInput
        source="dining_area_id"
        reference="dining_areas"
        sort={{ field: "position", order: "ASC" }}
      >
        <SelectInput optionText="name" helperText={false} />
      </ReferenceInput>
      <SelectInput
        source="shape"
        choices={tableShapeOptions}
        optionText={(choice: { id: string; name: string }) =>
          translate(`crm.tables.shape.${choice.id}`, { _: choice.name })
        }
        translateChoice={false}
        validate={required()}
        helperText={false}
      />
      <BooleanInput source="is_active" helperText={false} />
    </div>
  );
};
