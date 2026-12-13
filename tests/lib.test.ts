import { describe, expect, it } from "vitest";
import { breakdown, kwhPerDay, kwhPerMonth, PRESETS } from "../src/lib/appliances";
import { dayNumber, daysBetween, shortDate, today } from "../src/lib/dates";
import { LIMITS, parseAppliance, parseReading, parseTariff } from "../src/lib/forms";
import { cost, DAYS_PER_MONTH, DEFAULT_TARIFF, formatKwh, formatMoney } from "../src/lib/tariff";
import { changePercent, intervals, type Reading, summarize } from "../src/lib/usage";

const reading = (id: number, takenOn: string, value: number): Reading => ({ id, takenOn, value });

describe("dates", () => {
  it("parses real dates and rejects the rest", () => {
    expect(dayNumber("1970-01-02")).toBe(1);
    expect(dayNumber("2026-02-29")).toBeNull();
    expect(dayNumber("2028-02-29")).not.toBeNull();
    expect(dayNumber("2026-13-01")).toBeNull();
    expect(dayNumber("12/01/2026")).toBeNull();
    expect(daysBetween("2026-12-01", "2027-01-01")).toBe(31);
    expect(() => daysBetween("2026-12-01", "nope")).toThrow(/not a date: nope/);
    expect(() => daysBetween("nope", "2026-12-01")).toThrow(/not a date: nope/);
  });

  it("formats today and short labels", () => {
    expect(today(new Date(2026, 0, 5, 23, 59))).toBe("2026-01-05");
    expect(shortDate("2026-12-03")).toBe("3 Dec");
    expect(shortDate("bad")).toBe("bad");
  });
});

describe("usage", () => {
  it("works out each interval in date order, skipping ones that can't give a rate", () => {
    const list = intervals([
      reading(3, "2026-12-11", 1300),
      reading(1, "2026-12-01", 1200),
      reading(2, "2026-12-06", 1250),
      reading(4, "2026-12-11", 1310), // same day as id 3
      reading(5, "2026-12-15", 900), // went backwards
    ]);
    expect(list).toEqual([
      { from: "2026-12-01", to: "2026-12-06", days: 5, kwh: 50, perDay: 10 },
      { from: "2026-12-06", to: "2026-12-11", days: 5, kwh: 50, perDay: 10 },
    ]);
  });

  it("averages the recent window and the one before, weighting partial overlaps", () => {
    const summary = summarize(
      [
        reading(1, "2026-10-01", 0),
        reading(2, "2026-11-01", 310), // 31 days at 10/day
        reading(3, "2026-12-01", 600), // 30 days at ~9.67/day
        reading(4, "2026-12-11", 720), // 10 days at 12/day
      ],
      30,
    );
    // The last 30 days: 10 days at 12, then 20 days at 290/30.
    expect(summary.windowDays).toBe(30);
    expect(summary.perDay).toBeCloseTo((10 * 12 + 20 * (290 / 30)) / 30);
    // The 30 before: 10 days of November's rate and 20 of October's.
    expect(summary.previousPerDay).toBeCloseTo((10 * (290 / 30) + 20 * 10) / 30);
    expect(summary.intervals).toHaveLength(3);
  });

  it("covers what it can when readings are short", () => {
    expect(summarize([])).toEqual({ intervals: [], perDay: null, windowDays: 0, previousPerDay: null });
    const short = summarize([reading(1, "2026-12-01", 10), reading(2, "2026-12-05", 30)]);
    expect(short).toMatchObject({ perDay: 5, windowDays: 4, previousPerDay: null });
  });

  it("gives a rounded change only when both sides exist", () => {
    expect(changePercent(11, 10)).toBe(10);
    expect(changePercent(9, 12)).toBe(-25);
    expect(changePercent(null, 10)).toBeNull();
    expect(changePercent(10, null)).toBeNull();
    expect(changePercent(10, 0)).toBeNull();
  });
});

describe("tariff", () => {
  it("adds the standing charge per day", () => {
    expect(cost(100, 30, { unitRate: 0.25, standingCharge: 0.5, currency: "£" })).toBeCloseTo(40);
    expect(formatMoney(12.345, DEFAULT_TARIFF)).toBe("£12.35");
    expect(formatKwh(9.04)).toBe("9.0 kWh");
    expect(formatKwh(123.6)).toBe("124 kWh");
    expect(DAYS_PER_MONTH).toBeCloseTo(30.44, 2);
  });
});

describe("appliances", () => {
  it("estimates daily and monthly use", () => {
    const kettle = { name: "Kettle", watts: 2500, hoursPerDay: 0.2, daysPerWeek: 7 };
    expect(kwhPerDay(kettle)).toBeCloseTo(0.5);
    expect(kwhPerMonth({ ...kettle, daysPerWeek: 7 / 2 })).toBeCloseTo(0.25 * DAYS_PER_MONTH);
    for (const preset of PRESETS)
      expect(
        parseAppliance(preset.name, `${preset.watts}`, `${preset.hoursPerDay}`, `${preset.daysPerWeek}`).ok,
      ).toBe(true);
  });

  it("ranks appliances and compares them with the meter", () => {
    const list = [
      { id: 1, name: "TV", watts: 100, hoursPerDay: 4, daysPerWeek: 7 }, // 0.4
      { id: 2, name: "Heater", watts: 2000, hoursPerDay: 3, daysPerWeek: 7 }, // 6
      { id: 3, name: "Lamp", watts: 100, hoursPerDay: 4, daysPerWeek: 7 }, // 0.4
    ];
    const result = breakdown(list, 10);
    expect(result.items.map((i) => i.appliance.name)).toEqual(["Heater", "Lamp", "TV"]);
    expect(result.items[0]?.share).toBeCloseTo(0.6);
    expect(result.estimatedPerDay).toBeCloseTo(6.8);
    expect(result.unexplainedPerDay).toBeCloseTo(3.2);
    const unmeasured = breakdown(list, null);
    expect(unmeasured.unexplainedPerDay).toBeNull();
    expect(unmeasured.items[0]?.share).toBeNull();
    expect(breakdown(list, 0).items[0]?.share).toBeNull();
  });
});

describe("parseReading", () => {
  const existing = [reading(1, "2026-12-01", 1200), reading(2, "2026-12-10", 1300)];
  const parse = (date: string, value: string) => parseReading(date, value, existing, "2026-12-13");

  it("accepts a reading that fits", () => {
    expect(parse(" 2026-12-12 ", " 1310.5 ")).toEqual({
      ok: true,
      value: { takenOn: "2026-12-12", value: 1310.5 },
    });
    expect(parse("2026-12-05", "1250")).toEqual({ ok: true, value: { takenOn: "2026-12-05", value: 1250 } });
    expect(parseReading("2026-12-01", "0", [], "bad-today").ok).toBe(true);
  });

  it("explains what's wrong", () => {
    const error = (date: string, value: string) => {
      const result = parse(date, value);
      return result.ok ? "" : result.error;
    };
    expect(error("12/12/2026", "1")).toMatch(/YYYY-MM-DD/);
    expect(error("2026-12-14", "1400")).toMatch(/future/);
    expect(error("2026-12-12", "1,310")).toMatch(/digits and a dot/);
    expect(error("2026-12-12", "-5")).toMatch(/digits and a dot/);
    expect(error("2026-12-12", `${LIMITS.meter + 1}`)).toMatch(/more digits/);
    expect(error("2026-12-10", "1300")).toMatch(/already a reading for 10 Dec/);
    expect(error("2026-12-12", "1299")).toMatch(/lower than the 10 Dec reading \(1300\)/);
    expect(error("2026-12-05", "1301")).toMatch(/higher than the later 10 Dec reading/);
  });
});

describe("parseTariff and parseAppliance", () => {
  it("accepts sensible tariffs", () => {
    expect(parseTariff("0.245", "", " ₹ ")).toEqual({
      ok: true,
      value: { unitRate: 0.245, standingCharge: 0, currency: "₹" },
    });
  });

  it("rejects bad tariffs", () => {
    expect(parseTariff("0", "0.5", "£").ok).toBe(false);
    expect(parseTariff("abc", "0.5", "£").ok).toBe(false);
    expect(parseTariff("0.25", "x", "£").ok).toBe(false);
    expect(parseTariff("0.25", "0.5", "").ok).toBe(false);
    expect(parseTariff("0.25", "0.5", "EUROS").ok).toBe(false);
  });

  it("checks every appliance field", () => {
    expect(parseAppliance("  Kettle ", "2500", "0.2", "7")).toEqual({
      ok: true,
      value: { name: "Kettle", watts: 2500, hoursPerDay: 0.2, daysPerWeek: 7 },
    });
    expect(parseAppliance("", "1", "1", "1").ok).toBe(false);
    expect(parseAppliance("x".repeat(LIMITS.nameLength + 1), "1", "1", "1").ok).toBe(false);
    expect(parseAppliance("a", "0", "1", "1").ok).toBe(false);
    expect(parseAppliance("a", "1", "25", "1").ok).toBe(false);
    expect(parseAppliance("a", "1", "1", "2.5").ok).toBe(false);
    expect(parseAppliance("a", "1", "1", "8").ok).toBe(false);
  });
});
