import { useSQLiteContext } from "expo-sqlite";
import { useCallback, useEffect, useState } from "react";
import { type Db, getTariff, listAppliances, listReadings } from "../db/store";
import type { Appliance } from "../lib/appliances";
import { DEFAULT_TARIFF, type Tariff } from "../lib/tariff";
import type { Reading } from "../lib/usage";

export interface HomeData {
  readonly db: Db;
  readonly readings: Reading[];
  readonly appliances: Appliance[];
  readonly tariff: Tariff;
  readonly loaded: boolean;
  readonly reload: () => Promise<void>;
}

/** Everything the screens show, loaded from the database, plus a way to refresh it after a change. */
export function useHomeData(): HomeData {
  const db: Db = useSQLiteContext();
  const [readings, setReadings] = useState<Reading[]>([]);
  const [appliances, setAppliances] = useState<Appliance[]>([]);
  const [tariff, setTariff] = useState<Tariff>(DEFAULT_TARIFF);
  const [loaded, setLoaded] = useState(false);

  const reload = useCallback(async () => {
    const [r, a, t] = await Promise.all([listReadings(db), listAppliances(db), getTariff(db)]);
    setReadings(r);
    setAppliances(a);
    setTariff(t);
    setLoaded(true);
  }, [db]);

  useEffect(() => {
    void reload();
  }, [reload]);

  return { db, readings, appliances, tariff, loaded, reload };
}
