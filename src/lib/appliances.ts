// A rough breakdown of where the electricity goes, from what each appliance
// draws and how long it runs. It's an estimate to compare against the meter,
// not a measurement.

import { DAYS_PER_MONTH } from "./tariff";

export interface Appliance {
  readonly id: number;
  readonly name: string;
  /** Average power while it's on, in watts. */
  readonly watts: number;
  /** Hours it's on, on a day it's used. */
  readonly hoursPerDay: number;
  /** Days a week it's used, 1 to 7. */
  readonly daysPerWeek: number;
}

export type ApplianceInput = Omit<Appliance, "id">;

/**
 * Starting points with typical figures. Fridges cycle on and off, so their
 * "watts" is the average over a day, not the compressor's draw.
 */
export const PRESETS: readonly ApplianceInput[] = [
  { name: "Fridge freezer", watts: 40, hoursPerDay: 24, daysPerWeek: 7 },
  { name: "Electric oven", watts: 2000, hoursPerDay: 0.75, daysPerWeek: 4 },
  { name: "Kettle", watts: 2500, hoursPerDay: 0.2, daysPerWeek: 7 },
  { name: "Washing machine (40°C)", watts: 600, hoursPerDay: 1.5, daysPerWeek: 3 },
  { name: "Tumble dryer", watts: 2500, hoursPerDay: 1, daysPerWeek: 2 },
  { name: "Dishwasher", watts: 1100, hoursPerDay: 1.5, daysPerWeek: 4 },
  { name: "Electric shower", watts: 9000, hoursPerDay: 0.15, daysPerWeek: 7 },
  { name: "Space heater", watts: 2000, hoursPerDay: 3, daysPerWeek: 5 },
  { name: "TV", watts: 100, hoursPerDay: 4, daysPerWeek: 7 },
  { name: "Laptop", watts: 50, hoursPerDay: 6, daysPerWeek: 5 },
  { name: "LED bulb", watts: 8, hoursPerDay: 5, daysPerWeek: 7 },
  { name: "Wi-Fi router", watts: 10, hoursPerDay: 24, daysPerWeek: 7 },
];

/** Average kWh a day. */
export function kwhPerDay(appliance: ApplianceInput): number {
  return (appliance.watts / 1000) * appliance.hoursPerDay * (appliance.daysPerWeek / 7);
}

export function kwhPerMonth(appliance: ApplianceInput): number {
  return kwhPerDay(appliance) * DAYS_PER_MONTH;
}

export interface Breakdown {
  readonly items: readonly { appliance: Appliance; perDay: number; share: number | null }[];
  /** Sum of the estimates, kWh a day. */
  readonly estimatedPerDay: number;
  /** Measured use the estimates don't account for, or null without a measurement. */
  readonly unexplainedPerDay: number | null;
}

/**
 * Each appliance's estimate, biggest first, with its share of the measured use.
 * Shares are left out without a measurement to compare against.
 */
export function breakdown(appliances: readonly Appliance[], measuredPerDay: number | null): Breakdown {
  const items = appliances
    .map((appliance) => {
      const perDay = kwhPerDay(appliance);
      const share = measuredPerDay && measuredPerDay > 0 ? perDay / measuredPerDay : null;
      return { appliance, perDay, share };
    })
    .sort((a, b) => b.perDay - a.perDay || a.appliance.name.localeCompare(b.appliance.name));
  const estimatedPerDay = items.reduce((sum, item) => sum + item.perDay, 0);
  return {
    items,
    estimatedPerDay,
    unexplainedPerDay: measuredPerDay === null ? null : measuredPerDay - estimatedPerDay,
  };
}
