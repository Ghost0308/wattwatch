import { describe, expect, it } from "vitest";
import { dayBefore, previewReading, typedWheels, wheels } from "../src/lib/register";
import type { Reading } from "../src/lib/usage";

const reading = (id: number, takenOn: string, value: number): Reading => ({ id, takenOn, value });
const digits = (w: ReturnType<typeof wheels>) => w.whole.map((d) => d.digit).join("");
const padding = (w: ReturnType<typeof wheels>) => w.whole.filter((d) => d.padding).length;

describe("wheels", () => {
  it("splits a number into whole wheels and red tenths", () => {
    const w = wheels(11.73);
    expect(digits(w)).toBe("11");
    expect(w.tenths).toEqual(["7"]);
    expect(padding(w)).toBe(0);
  });

  it("pads with zero wheels like a meter", () => {
    const w = wheels(1350, 6, 0);
    expect(digits(w)).toBe("001350");
    expect(padding(w)).toBe(2);
    expect(w.tenths).toEqual([]);
  });

  it("rounds into the tenths wheel", () => {
    expect(wheels(9.96).tenths).toEqual(["0"]);
    expect(digits(wheels(9.96))).toBe("10");
  });

  it("shows zero for values that can't be on a meter", () => {
    expect(digits(wheels(Number.NaN))).toBe("0");
    expect(digits(wheels(-4))).toBe("0");
  });
});

describe("typedWheels", () => {
  it("shows what's typed with padding wheels in front", () => {
    const w = typedWheels("1350");
    expect(digits(w)).toBe("001350");
    expect(padding(w)).toBe(2);
    expect(w.tenths).toEqual([]);
  });

  it("puts digits after a dot on red wheels, at most two", () => {
    expect(typedWheels("1350.").tenths).toEqual([]);
    expect(typedWheels("1350.4").tenths).toEqual(["4"]);
    expect(typedWheels("1350.456").tenths).toEqual(["4", "5"]);
  });

  it("ignores anything that isn't a digit and leading zeros", () => {
    expect(digits(typedWheels("01,2a3"))).toBe("000123");
    expect(digits(typedWheels(""))).toBe("000000");
    expect(padding(typedWheels(""))).toBe(6);
  });

  it("grows past the minimum for long numbers", () => {
    expect(digits(typedWheels("12345678"))).toBe("12345678");
  });
});

describe("previewReading", () => {
  const readings = [reading(1, "2026-12-01", 1240), reading(2, "2026-11-11", 1000)];

  it("works out use since the reading before", () => {
    expect(previewReading("2026-12-11", "1350", readings)).toEqual({
      since: readings[0],
      days: 10,
      kwh: 110,
      perDay: 11,
    });
  });

  it("uses the reading just before a date in the past", () => {
    expect(previewReading("2026-11-21", "1100", readings)?.since).toEqual(readings[1]);
  });

  it("waits for a date and number that make sense", () => {
    expect(previewReading("2026-12-1", "1350", readings)).toBeNull();
    expect(previewReading("2026-12-11", "13,50", readings)).toBeNull();
    expect(previewReading("2026-12-11", "1200", readings)).toBeNull();
    expect(previewReading("2026-11-01", "900", readings)).toBeNull();
    expect(previewReading("2026-12-11", "1350", [])).toBeNull();
  });
});

describe("dayBefore", () => {
  it("goes back a day across months and years", () => {
    expect(dayBefore("2026-12-13")).toBe("2026-12-12");
    expect(dayBefore("2026-03-01")).toBe("2026-02-28");
    expect(dayBefore("2027-01-01")).toBe("2026-12-31");
  });

  it("leaves something that isn't a date alone", () => {
    expect(dayBefore("soon")).toBe("soon");
  });
});
