/** Formats the day an essay is dated, whatever the time zone of the machine that builds the page. */
export const formatDay = (date: string, options: Intl.DateTimeFormatOptions) =>
  new Date(date).toLocaleDateString("en-US", { timeZone: "UTC", ...options });
