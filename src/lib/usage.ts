// Turns meter readings into usage. A reading is the number on the meter on a
// given day; usage is the difference between two readings.

import { dayNumber, daysBetween } from "./dates";

export interface Reading {
  readonly id: number;
  /** "YYYY-MM-DD" */
  readonly takenOn: string;
  /** The meter's value in kWh. */
  readonly value: number;
}

export interface Interval {
  readonly from: string;
  readonly to: string;
  readonly days: number;
  readonly kwh: number;
  readonly perDay: number;
}

export interface UsageSummary {
  /** Intervals between readings, oldest first. */
  readonly intervals: readonly Interval[];
  /** Average kWh a day over the recent window, or null without two readings. */
  readonly perDay: number | null;
  /** How many days that average covers. */
  readonly windowDays: number;
  /** The average for the window before that one, to compare against. */
  readonly previousPerDay: number | null;
}

/** Readings sorted oldest first. */
export function sortReadings(readings: readonly Reading[]): Reading[] {
  return [...readings].sort((a, b) => a.takenOn.localeCompare(b.takenOn) || a.id - b.id);
}

/** The usage between each pair of consecutive readings. */
export function intervals(readings: readonly Reading[]): Interval[] {
  const sorted = sortReadings(readings);
  const out: Interval[] = [];
  for (let i = 1; i < sorted.length; i++) {
    const a = sorted[i - 1] as Reading;
    const b = sorted[i] as Reading;
    const days = daysBetween(a.takenOn, b.takenOn);
    const kwh = b.value - a.value;
    // Same-day readings and a meter that went backwards (replaced or misread)
    // can't give a rate, so they're left out rather than shown as nonsense.
    if (days <= 0 || kwh < 0) continue;
    out.push({ from: a.takenOn, to: b.takenOn, days, kwh, perDay: kwh / days });
  }
  return out;
}

/**
 * kWh a day across the part of `list` that falls between `start` and `end`
 * (day numbers). Usage inside an interval is assumed to be spread evenly.
 */
function averageBetween(list: readonly Interval[], start: number, end: number) {
  let kwh = 0;
  let days = 0;
  for (const interval of list) {
    const from = dayNumber(interval.from) as number;
    const to = dayNumber(interval.to) as number;
    const overlap = Math.min(to, end) - Math.max(from, start);
    if (overlap <= 0) continue;
    kwh += interval.perDay * overlap;
    days += overlap;
  }
  return days === 0 ? null : { perDay: kwh / days, days };
}

/** Average use over the last `windowDays` days of readings, and the window before. */
export function summarize(readings: readonly Reading[], windowDays = 30): UsageSummary {
  const list = intervals(readings);
  const last = list.at(-1);
  if (last === undefined) return { intervals: list, perDay: null, windowDays: 0, previousPerDay: null };
  const end = dayNumber(last.to) as number;
  const recent = averageBetween(list, end - windowDays, end);
  const before = averageBetween(list, end - 2 * windowDays, end - windowDays);
  return {
    intervals: list,
    perDay: recent?.perDay ?? null,
    windowDays: recent?.days ?? 0,
    previousPerDay: before?.perDay ?? null,
  };
}

/** Percentage change from `before` to `now`, rounded, or null if there's nothing to compare. */
export function changePercent(now: number | null, before: number | null): number | null {
  if (now === null || before === null || before === 0) return null;
  return Math.round(((now - before) / before) * 100);
}
