// The `Db` slice of expo-sqlite, backed by Node's built-in SQLite, so the
// store's real SQL runs in tests without a device.

import { DatabaseSync } from "node:sqlite";
import type { Db } from "../src/db/store";

type Param = string | number | null;

export function memoryDb(): Db & { raw: DatabaseSync } {
  const raw = new DatabaseSync(":memory:");
  const plain = <T>(row: unknown): T => ({ ...(row as object) }) as T;
  return {
    raw,
    async execAsync(source: string) {
      raw.exec(source);
    },
    async runAsync(source: string, params: Param[]) {
      const result = raw.prepare(source).run(...params);
      return { lastInsertRowId: Number(result.lastInsertRowid), changes: Number(result.changes) };
    },
    async getAllAsync<T>(source: string, params: Param[]) {
      return raw
        .prepare(source)
        .all(...params)
        .map((row) => plain<T>(row));
    },
    async getFirstAsync<T>(source: string, params: Param[]) {
      const row = raw.prepare(source).get(...params);
      return row === undefined ? null : plain<T>(row);
    },
  };
}
