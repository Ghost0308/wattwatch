import { useState } from "react";
import { Pressable, Text, View } from "react-native";
import { deleteReading } from "../db/store";
import { shortDate } from "../lib/dates";
import { cost, DAYS_PER_MONTH, formatKwh, formatMoney } from "../lib/tariff";
import { changePercent, type Interval, sortReadings, summarize } from "../lib/usage";
import { colors, ui } from "./theme";
import type { HomeData } from "./useHomeData";

const CHART_BARS = 8;
const CHART_HEIGHT = 140;

export function UsageScreen({ data, onAddReading }: { data: HomeData; onAddReading: () => void }) {
  const { readings, tariff } = data;
  const summary = summarize(readings);
  const [confirming, setConfirming] = useState<number | null>(null);

  const remove = async (id: number) => {
    if (confirming !== id) {
      setConfirming(id);
      return;
    }
    setConfirming(null);
    await deleteReading(data.db, id);
    await data.reload();
  };

  if (summary.perDay === null) {
    return (
      <View style={ui.screen}>
        <View style={ui.card}>
          <Text style={ui.heading}>Start with two readings</Text>
          <Text style={ui.body}>
            Write down the number on your electricity meter today, and again in a few days. wattwatch works
            out how much you use a day and what that costs.
          </Text>
          <Text style={ui.muted}>
            {readings.length === 1 ? "You have one reading so far." : "You don't have any readings yet."}
          </Text>
          <Pressable style={ui.button} onPress={onAddReading} accessibilityRole="button">
            <Text style={ui.buttonText}>Add a reading</Text>
          </Pressable>
        </View>
        <ReadingList data={data} confirming={confirming} onDelete={remove} />
      </View>
    );
  }

  const perMonth = summary.perDay * DAYS_PER_MONTH;
  const change = changePercent(summary.perDay, summary.previousPerDay);
  return (
    <View style={ui.screen}>
      <View style={ui.card}>
        <Text style={ui.muted}>Average over the last {summary.windowDays} days</Text>
        <Text style={ui.big} accessibilityRole="header">
          {formatKwh(summary.perDay)} a day
        </Text>
        <Text style={ui.body}>
          About {formatKwh(perMonth)} and {formatMoney(cost(perMonth, DAYS_PER_MONTH, tariff), tariff)} a
          month at your tariff.
        </Text>
        {change !== null ? (
          <Text style={[ui.body, { color: change > 0 ? colors.danger : colors.accent }]}>
            {change === 0
              ? "The same as the 30 days before."
              : `${Math.abs(change)}% ${change > 0 ? "more" : "less"} than the 30 days before.`}
          </Text>
        ) : null}
      </View>
      <Chart intervals={summary.intervals.slice(-CHART_BARS)} />
      <ReadingList data={data} confirming={confirming} onDelete={remove} />
    </View>
  );
}

function Chart({ intervals }: { intervals: readonly Interval[] }) {
  const max = Math.max(...intervals.map((i) => i.perDay));
  const description = intervals
    .map((i) => `${shortDate(i.from)} to ${shortDate(i.to)}: ${formatKwh(i.perDay)} a day`)
    .join(". ");
  return (
    <View style={ui.card}>
      <Text style={ui.heading}>kWh a day between readings</Text>
      <View
        style={{ flexDirection: "row", alignItems: "flex-end", gap: 6, height: CHART_HEIGHT }}
        accessible
        accessibilityLabel={description}
      >
        {intervals.map((interval) => (
          <View key={interval.to} style={{ flex: 1, maxWidth: 64, alignItems: "center", gap: 4 }}>
            <Text style={[ui.muted, { fontSize: 12 }]}>{interval.perDay.toFixed(1)}</Text>
            <View
              style={{
                width: "100%",
                height: Math.max(4, ((CHART_HEIGHT - 40) * interval.perDay) / max),
                backgroundColor: colors.bar,
                borderRadius: 4,
              }}
            />
            <Text style={[ui.muted, { fontSize: 11 }]} numberOfLines={1}>
              {shortDate(interval.to)}
            </Text>
          </View>
        ))}
      </View>
    </View>
  );
}

function ReadingList({
  data,
  confirming,
  onDelete,
}: {
  data: HomeData;
  confirming: number | null;
  onDelete: (id: number) => void;
}) {
  const newestFirst = sortReadings(data.readings).reverse();
  if (newestFirst.length === 0) return null;
  return (
    <View style={ui.card}>
      <Text style={ui.heading}>Readings</Text>
      {newestFirst.map((reading) => (
        <View key={reading.id} style={[ui.row, { justifyContent: "space-between" }]}>
          <Text style={ui.body}>
            {shortDate(reading.takenOn)} {reading.takenOn.slice(0, 4)}: {reading.value} kWh
          </Text>
          <Pressable
            style={ui.secondaryButton}
            onPress={() => onDelete(reading.id)}
            accessibilityRole="button"
            accessibilityLabel={
              confirming === reading.id
                ? `Confirm deleting the ${reading.takenOn} reading`
                : `Delete the ${reading.takenOn} reading`
            }
          >
            <Text style={[ui.secondaryText, confirming === reading.id ? { color: colors.danger } : null]}>
              {confirming === reading.id ? "Tap again to delete" : "Delete"}
            </Text>
          </Pressable>
        </View>
      ))}
    </View>
  );
}
