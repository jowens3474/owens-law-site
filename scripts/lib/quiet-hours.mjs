// Quiet hours for the social poster: nothing posts from 9 p.m. until 7 a.m.
// America/Chicago. Pure functions; each takes a Date so tests can inject time.

export const QUIET_START_HOUR = 21;
export const QUIET_END_HOUR = 7;

const TIME_ZONE = "America/Chicago";

// Chicago-local calendar date and hour (0-23) for an instant.
export function chicagoParts(date) {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: TIME_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    hourCycle: "h23",
  }).formatToParts(date);
  const get = (type) => parts.find((p) => p.type === type).value;
  return {
    isoDate: `${get("year")}-${get("month")}-${get("day")}`,
    hour: Number(get("hour")) % 24,
  };
}

// True from 9 p.m. up to (not including) 7 a.m. Chicago time.
export function isQuietHours(date) {
  const { hour } = chicagoParts(date);
  return hour >= QUIET_START_HOUR || hour < QUIET_END_HOUR;
}

// [today, yesterday] as Chicago calendar dates. Yesterday is computed on the
// calendar date, not by subtracting 24 hours, so DST-change days are right.
export function postableDates(date) {
  const { isoDate } = chicagoParts(date);
  const [y, m, d] = isoDate.split("-").map(Number);
  const yesterday = new Date(Date.UTC(y, m - 1, d - 1)).toISOString().slice(0, 10);
  return [isoDate, yesterday];
}
