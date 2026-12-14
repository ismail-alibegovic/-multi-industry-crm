import { bs, enUS, fr, type Locale } from "date-fns/locale";
import { useLocaleState } from "ra-core";

export const getDateFnsLocale = (locale: string): Locale => {
  if (locale.startsWith("bs")) return bs;
  if (locale.startsWith("fr")) return fr;
  return enUS;
};

/** The date-fns locale that matches the language picked in the app */
export const useDateFnsLocale = (): Locale => {
  const [locale = "bs"] = useLocaleState();
  return getDateFnsLocale(locale);
};
