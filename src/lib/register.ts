// Numbers shown the way an electricity meter shows them: a row of digit wheels,
// whole kWh on black wheels and tenths on a red one.

import { dayNumber, daysBetween } from "./dates";
import { parseNumber } from "./forms";
import { type Reading, sortReadings } from "./usage";

export interface Wheels {
  /** Whole-number digits, left to right. Leading wheels that are only padding are marked. */
  readonly whole: readonly { readonly digit: string; readonly padding: boolean }[];
  /** Digits after the decimal point. */
  readonly tenths: readonly string[];
}

/**
 * Splits a number into wheels. `minWhole` pads the left with zeros like a meter's
 * unused wheels; `decimals` is how many red wheels to show.
 */
export function wheels(value: number, minWhole = 1, decimals = 1): Wheels {
  const safe = Number.isFinite(value) && value >= 0 ? value : 0;
  const fixed = safe.toFixed(decimals);
  const [int = "0", frac = ""] = fixed.split(".");
  const padded = int.padStart(minWhole, "0");
  const padCount = padded.length - int.length;
  return {
    whole: padded.split("").map((digit, i) => ({ digit, padding: i < padCount })),
    tenths: frac.split(""),
  };
}

/**
 * What someone has typed so far, as wheels. Digits after a dot go on red wheels,
 * and anything that isn't a digit is ignored, so the display never jumps.
 */
export function typedWheels(text: string, minWhole = 6): Wheels {
  const [intPart = "", fracPart] = text.replace(/[^\d.]/g, "").split(".");
  const int = intPart.replace(/^0+(?=\d)/, "");
  const padded = int.padStart(minWhole, "0");
  const padCount = padded.length - int.length;
  return {
    whole: padded.split("").map((digit, i) => ({ digit, padding: i < padCount })),
    tenths: fracPart === undefined ? [] : fracPart.slice(0, 2).split(""),
  };
}

export interface ReadingPreview {
  readonly since: Reading;
  readonly days: number;
  readonly kwh: number;
  readonly perDay: number;
}

/**
 * While someone types a reading: how much they've used since the reading before
 * it. Null until the date and number make sense together.
 */
export function previewReading(
  dateText: string,
  valueText: string,
  readings: readonly Reading[],
): ReadingPreview | null {
  const date = dateText.trim();
  if (dayNumber(date) === null) return null;
  const value = parseNumber(valueText);
  if (value === null) return null;
  const since = sortReadings(readings)
    .filter((r) => r.takenOn < date)
    .at(-1);
  if (!since || value < since.value) return null;
  const days = daysBetween(since.takenOn, date);
  const kwh = value - since.value;
  return { since, days, kwh, perDay: kwh / days };
}

/** The day before a "YYYY-MM-DD" date. */
export function dayBefore(date: string): string {
  const n = dayNumber(date);
  if (n === null) return date;
  return new Date((n - 1) * 86_400_000).toISOString().slice(0, 10);
}
