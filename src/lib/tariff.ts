// What electricity costs. Most bills are a price per kWh plus a fixed daily
// (standing) charge, so that's what's modelled.

export interface Tariff {
  /** Price of one kWh, in the user's currency. */
  readonly unitRate: number;
  /** Fixed charge per day, in the same currency. */
  readonly standingCharge: number;
  /** Symbol shown in front of amounts, like "£", "$" or "₹". */
  readonly currency: string;
}

export const DEFAULT_TARIFF: Tariff = { unitRate: 0.25, standingCharge: 0.5, currency: "£" };

/** The average month, so monthly figures don't jump between 28 and 31 days. */
export const DAYS_PER_MONTH = 365.25 / 12;

export function cost(kwh: number, days: number, tariff: Tariff): number {
  return kwh * tariff.unitRate + days * tariff.standingCharge;
}

export function formatMoney(amount: number, tariff: Tariff): string {
  return `${tariff.currency}${amount.toFixed(2)}`;
}

export function formatKwh(kwh: number): string {
  return `${kwh >= 100 ? Math.round(kwh) : kwh.toFixed(1)} kWh`;
}
