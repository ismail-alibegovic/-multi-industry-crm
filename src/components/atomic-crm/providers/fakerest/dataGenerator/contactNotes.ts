import { datatype, random } from "faker/locale/en_US";

import { defaultNoteStatuses } from "../../../root/defaultConfiguration";
import type { ContactNote } from "../../../types";
import type { Db } from "./types";
import { randomDate } from "./utils";

const noteSentences = [
  "Called to confirm the date.",
  "Prefers a quiet table by the window.",
  "Asked for a price offer for a group.",
  "Paid the deposit by bank transfer.",
  "Prefers to be contacted on WhatsApp.",
  "Mentioned a birthday in the family next month.",
  "Very happy with the last visit, wants to come back.",
  "Allergic to nuts, tell the kitchen.",
  "Asked for the invoice to be sent by email.",
  "Comes in with colleagues on Fridays.",
  "Wants to bring their own cake.",
  "Recommended us to friends.",
  "Asked if we can do vegetarian options.",
  "Will call back next week with the final number.",
];

export const generateContactNotes = (db: Db): ContactNote[] => {
  return Array.from(Array(1200).keys()).map((id) => {
    const contact = random.arrayElement(db.contacts);
    const date = randomDate(new Date(contact.first_seen));
    contact.last_seen =
      date > new Date(contact.last_seen)
        ? date.toISOString()
        : contact.last_seen;
    return {
      id,
      contact_id: contact.id,
      text: random
        .arrayElements(noteSentences, datatype.number({ min: 1, max: 3 }))
        .join(" "),
      date: date.toISOString(),
      sales_id: contact.sales_id!,
      status: random.arrayElement(defaultNoteStatuses).value,
    };
  });
};
