// Checks what people type before it's stored. Each parser returns either the
// clean value or one message saying what to fix.

import type { ApplianceInput } from "./appliances";
import { dayNumber, shortDate } from "./dates";
import type { Tariff } from "./tariff";
import { type Reading, sortReadings } from "./usage";

export type Parsed<T> = { ok: true; value: T } | { ok: false; error: string };

const fail = (error: string): Parsed<never> => ({ ok: false, error });

export const LIMITS = {
  meter: 10_000_000,
  watts: 50_000,
  unitRate: 100,
  standingCharge: 100,
  nameLength: 40,
  currencyLength: 4,
} as const;

/** A non-negative decimal like "12345.6". Commas aren't accepted, so "1,234" can't be misread. */
export function parseNumber(text: string): number | null {
  const trimmed = text.trim();
  if (!/^\d+(\.\d+)?$/.test(trimmed)) return null;
  return Number(trimmed);
}

export interface ReadingInput {
  readonly takenOn: string;
  readonly value: number;
}

/**
 * A new meter reading. It has to fit between the readings around it, since a
 * meter only counts up. A lower number usually means a typo or a misread digit.
 */
export function parseReading(
  dateText: string,
  valueText: string,
  existing: readonly Reading[],
  todayDate: string,
): Parsed<ReadingInput> {
  const takenOn = dateText.trim();
  const day = dayNumber(takenOn);
  if (day === null) return fail("Enter the date as YYYY-MM-DD.");
  if (day > (dayNumber(todayDate) ?? Number.POSITIVE_INFINITY)) {
    return fail("That date is in the future.");
  }
  const value = parseNumber(valueText);
  if (value === null) return fail("Enter the number on the meter, using digits and a dot.");
  if (value > LIMITS.meter) return fail("That's more digits than a home meter has.");

  const sorted = sortReadings(existing);
  if (sorted.some((r) => r.takenOn === takenOn)) {
    return fail(`There's already a reading for ${shortDate(takenOn)}. Delete it first to change it.`);
  }
  const before = sorted.filter((r) => r.takenOn < takenOn).at(-1);
  const after = sorted.find((r) => r.takenOn > takenOn);
  if (before && value < before.value) {
    return fail(
      `That's lower than the ${shortDate(before.takenOn)} reading (${before.value}). Meters only count up.`,
    );
  }
  if (after && value > after.value) {
    return fail(`That's higher than the later ${shortDate(after.takenOn)} reading (${after.value}).`);
  }
  return { ok: true, value: { takenOn, value } };
}

export function parseTariff(
  unitRateText: string,
  standingText: string,
  currencyText: string,
): Parsed<Tariff> {
  const unitRate = parseNumber(unitRateText);
  if (unitRate === null || unitRate <= 0 || unitRate > LIMITS.unitRate) {
    return fail("Enter the price per kWh from your bill, like 0.25.");
  }
  const standingCharge = parseNumber(standingText.trim() === "" ? "0" : standingText);
  if (standingCharge === null || standingCharge > LIMITS.standingCharge) {
    return fail("Enter the daily standing charge, or 0 if your bill doesn't have one.");
  }
  const currency = currencyText.trim();
  if (currency.length === 0 || currency.length > LIMITS.currencyLength) {
    return fail("Enter a currency symbol, like £, $ or ₹.");
  }
  return { ok: true, value: { unitRate, standingCharge, currency } };
}

export function parseAppliance(
  nameText: string,
  wattsText: string,
  hoursText: string,
  daysText: string,
): Parsed<ApplianceInput> {
  const name = nameText.trim();
  if (name.length === 0) return fail("Give the appliance a name.");
  if (name.length > LIMITS.nameLength) return fail(`Keep the name under ${LIMITS.nameLength} characters.`);
  const watts = parseNumber(wattsText);
  if (watts === null || watts <= 0 || watts > LIMITS.watts) {
    return fail("Enter its power in watts. It's usually on a label on the back or underneath.");
  }
  const hoursPerDay = parseNumber(hoursText);
  if (hoursPerDay === null || hoursPerDay <= 0 || hoursPerDay > 24) {
    return fail("Enter the hours it's on in a day, from more than 0 up to 24.");
  }
  const daysPerWeek = parseNumber(daysText);
  if (daysPerWeek === null || !Number.isInteger(daysPerWeek) || daysPerWeek < 1 || daysPerWeek > 7) {
    return fail("Enter how many days a week it's used, 1 to 7.");
  }
  return { ok: true, value: { name, watts, hoursPerDay, daysPerWeek } };
}
