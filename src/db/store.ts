// Everything wattwatch keeps, in one SQLite database on the device.
//
// `Db` is the slice of expo-sqlite's SQLiteDatabase this file uses. Keeping it
// small means the same code runs in the tests against Node's built-in SQLite.

import type { Appliance, ApplianceInput } from "../lib/appliances";
import type { ReadingInput } from "../lib/forms";
import { DEFAULT_TARIFF, type Tariff } from "../lib/tariff";
import type { Reading } from "../lib/usage";

type Param = string | number | null;

export interface Db {
  execAsync(source: string): Promise<void>;
  runAsync(source: string, params: Param[]): Promise<{ lastInsertRowId: number; changes: number }>;
  getAllAsync<T>(source: string, params: Param[]): Promise<T[]>;
  getFirstAsync<T>(source: string, params: Param[]): Promise<T | null>;
}

/** Each step moves the schema up one version. Never edit a step once it has shipped. */
const MIGRATIONS: readonly string[] = [
  `CREATE TABLE readings (
     id INTEGER PRIMARY KEY AUTOINCREMENT,
     taken_on TEXT NOT NULL UNIQUE,
     value REAL NOT NULL CHECK (value >= 0)
   );
   CREATE TABLE appliances (
     id INTEGER PRIMARY KEY AUTOINCREMENT,
     name TEXT NOT NULL,
     watts REAL NOT NULL CHECK (watts > 0),
     hours_per_day REAL NOT NULL CHECK (hours_per_day > 0 AND hours_per_day <= 24),
     days_per_week INTEGER NOT NULL CHECK (days_per_week BETWEEN 1 AND 7)
   );
   CREATE TABLE settings (
     key TEXT PRIMARY KEY,
     value TEXT NOT NULL
   );`,
];

export const SCHEMA_VERSION = MIGRATIONS.length;

/** Brings the database up to the current schema. Safe to call on every start. */
export async function migrate(db: Db): Promise<void> {
  const row = await db.getFirstAsync<{ user_version: number }>("PRAGMA user_version", []);
  const current = row?.user_version ?? 0;
  if (current > SCHEMA_VERSION) {
    throw new Error(`The database is from a newer version of wattwatch (schema ${current}).`);
  }
  for (let version = current; version < SCHEMA_VERSION; version++) {
    // PRAGMA can't take bound parameters, but `version` is a number we control.
    await db.execAsync(`BEGIN; ${MIGRATIONS[version]} PRAGMA user_version = ${version + 1}; COMMIT;`);
  }
}

export async function listReadings(db: Db): Promise<Reading[]> {
  return db.getAllAsync<Reading>(
    "SELECT id, taken_on AS takenOn, value FROM readings ORDER BY taken_on, id",
    [],
  );
}

export async function addReading(db: Db, reading: ReadingInput): Promise<number> {
  const result = await db.runAsync("INSERT INTO readings (taken_on, value) VALUES (?, ?)", [
    reading.takenOn,
    reading.value,
  ]);
  return result.lastInsertRowId;
}

export async function deleteReading(db: Db, id: number): Promise<void> {
  await db.runAsync("DELETE FROM readings WHERE id = ?", [id]);
}

export async function listAppliances(db: Db): Promise<Appliance[]> {
  return db.getAllAsync<Appliance>(
    `SELECT id, name, watts, hours_per_day AS hoursPerDay, days_per_week AS daysPerWeek
     FROM appliances ORDER BY id`,
    [],
  );
}

export async function addAppliance(db: Db, appliance: ApplianceInput): Promise<number> {
  const result = await db.runAsync(
    "INSERT INTO appliances (name, watts, hours_per_day, days_per_week) VALUES (?, ?, ?, ?)",
    [appliance.name, appliance.watts, appliance.hoursPerDay, appliance.daysPerWeek],
  );
  return result.lastInsertRowId;
}

export async function deleteAppliance(db: Db, id: number): Promise<void> {
  await db.runAsync("DELETE FROM appliances WHERE id = ?", [id]);
}

/** The saved tariff, or the default if there isn't one or it doesn't parse. */
export async function getTariff(db: Db): Promise<Tariff> {
  const row = await db.getFirstAsync<{ value: string }>(
    "SELECT value FROM settings WHERE key = 'tariff'",
    [],
  );
  if (!row) return DEFAULT_TARIFF;
  try {
    const saved = JSON.parse(row.value) as Partial<Tariff>;
    if (
      typeof saved.unitRate === "number" &&
      typeof saved.standingCharge === "number" &&
      typeof saved.currency === "string"
    ) {
      return { unitRate: saved.unitRate, standingCharge: saved.standingCharge, currency: saved.currency };
    }
  } catch {
    // Fall through to the default below.
  }
  return DEFAULT_TARIFF;
}

export async function saveTariff(db: Db, tariff: Tariff): Promise<void> {
  await db.runAsync(
    "INSERT INTO settings (key, value) VALUES ('tariff', ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value",
    [JSON.stringify(tariff)],
  );
}
