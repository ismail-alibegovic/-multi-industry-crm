import { required, useTranslate } from "ra-core";
import { AutocompleteInput } from "@/components/admin/autocomplete-input";
import { DateTimeInput } from "@/components/admin/date-time-input";
import { NumberInput } from "@/components/admin/number-input";
import { ReferenceInput } from "@/components/admin/reference-input";
import { SelectInput } from "@/components/admin/select-input";
import { TextInput } from "@/components/admin/text-input";
import { Separator } from "@/components/ui/separator";

import { useBusinessTerms } from "../packs/useOrganization";
import type { RestaurantTable } from "../types";
import {
  reservationSourceOptions,
  reservationStatusOptions,
} from "./reservationOptions";

const tableOptionText = (table: RestaurantTable) =>
  `${table.label} · ${table.seats} seats`;

export const ReservationInputs = () => {
  const translate = useTranslate();
  const terms = useBusinessTerms();
  return (
    <div className="flex flex-col gap-6">
      <section className="grid gap-4 md:grid-cols-3">
        <DateTimeInput
          source="starts_at"
          validate={required()}
          helperText={false}
        />
        <NumberInput
          source="party_size"
          min={1}
          max={500}
          validate={required()}
          helperText={false}
        />
        <ReferenceInput
          source="table_id"
          reference="restaurant_tables"
          sort={{ field: "label", order: "ASC" }}
          filter={{ is_active: true }}
          perPage={200}
        >
          <SelectInput
            optionText={tableOptionText}
            emptyText={translate("crm.reservations.no_table", {
              _: "Assign later",
            })}
            helperText={false}
          />
        </ReferenceInput>
      </section>

      <Separator />

      <section className="flex flex-col gap-4">
        <h3 className="text-base font-medium">
          {translate("crm.reservations.guest_section", {
            _: terms.contact,
          })}
        </h3>
        <ReferenceInput source="contact_id" reference="contacts" perPage={10}>
          <AutocompleteInput
            label={translate("crm.reservations.existing_guest", {
              _: `Existing ${terms.contact.toLowerCase()}`,
            })}
            helperText={translate("crm.reservations.existing_guest_help", {
              _: "Search by name. Leave empty for a new or walk-in guest.",
            })}
          />
        </ReferenceInput>
        <div className="grid gap-4 md:grid-cols-2">
          <TextInput source="guest_name" helperText={false} />
          <TextInput source="guest_phone" type="tel" helperText={false} />
        </div>
      </section>

      <Separator />

      <section className="grid gap-4 md:grid-cols-3">
        <SelectInput
          source="status"
          choices={reservationStatusOptions}
          optionText={(choice: { id: string; name: string }) =>
            translate(`crm.reservations.status.${choice.id}`, {
              _: choice.name,
            })
          }
          translateChoice={false}
          validate={required()}
          helperText={false}
        />
        <SelectInput
          source="source"
          choices={reservationSourceOptions}
          optionText={(choice: { id: string; name: string }) =>
            translate(`crm.reservations.source.${choice.id}`, {
              _: choice.name,
            })
          }
          translateChoice={false}
          validate={required()}
          helperText={false}
        />
        <NumberInput
          source="duration_minutes"
          min={15}
          max={720}
          step={15}
          helperText={false}
        />
        <TextInput
          source="occasion"
          helperText={false}
          className="md:col-span-3"
        />
        <TextInput
          source="notes"
          multiline
          rows={3}
          helperText={false}
          className="md:col-span-3"
        />
      </section>
    </div>
  );
};
