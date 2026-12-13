import { describe, expect, it } from "vitest";
import {
  addAppliance,
  addReading,
  deleteAppliance,
  deleteReading,
  getTariff,
  listAppliances,
  listReadings,
  migrate,
  SCHEMA_VERSION,
  saveTariff,
} from "../src/db/store";
import { DEFAULT_TARIFF } from "../src/lib/tariff";
import { memoryDb } from "./sqlite";

async function fresh() {
  const db = memoryDb();
  await migrate(db);
  return db;
}

describe("migrate", () => {
  it("creates the schema once and can run again safely", async () => {
    const db = await fresh();
    await migrate(db);
    expect(db.raw.prepare("PRAGMA user_version").get()).toEqual({ user_version: SCHEMA_VERSION });
    const tables = db.raw
      .prepare(
        "SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%' ORDER BY name",
      )
      .all()
      .map((r) => (r as { name: string }).name);
    expect(tables).toEqual(["appliances", "readings", "settings"]);
  });

  it("refuses a database from a newer version", async () => {
    const db = memoryDb();
    db.raw.exec(`PRAGMA user_version = ${SCHEMA_VERSION + 1}`);
    await expect(migrate(db)).rejects.toThrow(/newer version/);
  });
});

describe("readings", () => {
  it("adds, lists in date order and deletes", async () => {
    const db = await fresh();
    const later = await addReading(db, { takenOn: "2026-12-10", value: 1300.5 });
    await addReading(db, { takenOn: "2026-12-01", value: 1200 });
    expect(await listReadings(db)).toEqual([
      { id: 2, takenOn: "2026-12-01", value: 1200 },
      { id: later, takenOn: "2026-12-10", value: 1300.5 },
    ]);
    await deleteReading(db, later);
    expect((await listReadings(db)).map((r) => r.takenOn)).toEqual(["2026-12-01"]);
  });

  it("keeps one reading per day and no negative values, even if a caller skips the form", async () => {
    const db = await fresh();
    await addReading(db, { takenOn: "2026-12-01", value: 1 });
    await expect(addReading(db, { takenOn: "2026-12-01", value: 2 })).rejects.toThrow(/UNIQUE/);
    await expect(addReading(db, { takenOn: "2026-12-02", value: -1 })).rejects.toThrow(/CHECK/);
  });
});

describe("appliances", () => {
  it("adds, lists and deletes", async () => {
    const db = await fresh();
    const id = await addAppliance(db, { name: "Kettle", watts: 2500, hoursPerDay: 0.2, daysPerWeek: 7 });
    expect(await listAppliances(db)).toEqual([
      { id, name: "Kettle", watts: 2500, hoursPerDay: 0.2, daysPerWeek: 7 },
    ]);
    await deleteAppliance(db, id);
    expect(await listAppliances(db)).toEqual([]);
  });

  it("rejects impossible values at the database too", async () => {
    const db = await fresh();
    await expect(addAppliance(db, { name: "x", watts: 10, hoursPerDay: 25, daysPerWeek: 7 })).rejects.toThrow(
      /CHECK/,
    );
  });
});

describe("tariff", () => {
  it("falls back to the default, saves and overwrites", async () => {
    const db = await fresh();
    expect(await getTariff(db)).toEqual(DEFAULT_TARIFF);
    await saveTariff(db, { unitRate: 0.3, standingCharge: 0.6, currency: "$" });
    await saveTariff(db, { unitRate: 8, standingCharge: 0, currency: "₹" });
    expect(await getTariff(db)).toEqual({ unitRate: 8, standingCharge: 0, currency: "₹" });
  });

  it("ignores a saved value that's damaged", async () => {
    const db = await fresh();
    db.raw.exec("INSERT INTO settings (key, value) VALUES ('tariff', 'not json')");
    expect(await getTariff(db)).toEqual(DEFAULT_TARIFF);
    db.raw.exec(`UPDATE settings SET value = '{"unitRate":"0.3"}' WHERE key = 'tariff'`);
    expect(await getTariff(db)).toEqual(DEFAULT_TARIFF);
  });
});
