import { datatype, random } from "faker/locale/en_US";

import { defaultTaskTypes } from "../../../root/defaultConfiguration";
import type { Task } from "../../../types";
import type { Db } from "./types";
import { randomDate } from "./utils";

export const type: string[] = [
  "email",
  "email",
  "email",
  "email",
  "email",
  "email",
  "call",
  "call",
  "call",
  "call",
  "call",
  "call",
  "call",
  "call",
  "call",
  "call",
  "call",
  "demo",
  "lunch",
  "meeting",
  "follow-up",
  "follow-up",
  "thank-you",
  "ship",
  "none",
];

const taskTexts = [
  "Confirm the date and number of people",
  "Send the menu and price offer",
  "Call back about the deposit",
  "Ask how the visit went",
  "Send a thank-you message",
  "Check if the invoice was paid",
  "Remind about the booking the day before",
  "Follow up on the quote sent last week",
  "Agree on the final guest count",
  "Ask about allergies and special requests",
  "Book a call to plan the details",
  "Send the contract for signature",
];

export const generateTasks = (db: Db) => {
  return Array.from(Array(400).keys()).map<Task>((id) => {
    const contact = random.arrayElement(db.contacts);
    contact.nb_tasks = (contact.nb_tasks ?? 0) + 1;
    return {
      id,
      contact_id: contact.id,
      type: random.arrayElement(defaultTaskTypes).value,
      text: random.arrayElement(taskTexts),
      due_date: randomDate(
        datatype.boolean() ? new Date() : new Date(contact.first_seen),
        new Date(Date.now() + 100 * 24 * 60 * 60 * 1000),
      ).toISOString(),
      done_date: undefined,
      sales_id: 0,
      created_at: randomDate(new Date(contact.first_seen)).toISOString(),
    };
  });
};
