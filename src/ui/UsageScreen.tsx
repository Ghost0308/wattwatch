import { useState } from "react";
import { Pressable, Text, View } from "react-native";
import { deleteReading } from "../db/store";
import { shortDate } from "../lib/dates";
import { typedWheels, wheels } from "../lib/register";
import { cost, DAYS_PER_MONTH, formatKwh, formatMoney } from "../lib/tariff";
import {
  changePercent,
  type Interval,
  sortReadings,
  summarize,
  intervals as toIntervals,
} from "../lib/usage";
import { Band, Body, Section } from "./Layout";
import { Register } from "./Register";
import { colors, pressable, ui } from "./theme";
import type { HomeData } from "./useHomeData";

const CHART_BARS = 8;
const CHART_HEIGHT = 150;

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
      <View>
        <Band>
          <Text style={ui.title} accessibilityRole="header">
            Start with two readings
          </Text>
          <Register wheels={typedWheels("")} label="An empty meter" size="medium" />
          <Text style={ui.body}>
            Write down the number on your electricity meter today, and again in a few days. wattwatch works
            out how much you use a day and what that costs.
          </Text>
          <Text style={[ui.body, ui.strong]}>
            {readings.length === 1 ? "You have one reading so far." : "You don't have any readings yet."}
          </Text>
          <Pressable style={pressable(ui.darkButton)} onPress={onAddReading} accessibilityRole="button">
            <Text style={ui.darkButtonText}>Add a reading</Text>
          </Pressable>
        </Band>
        <Body>
          <ReadingList data={data} confirming={confirming} onDelete={remove} />
        </Body>
      </View>
    );
  }

  const perDay = summary.perDay;
  const perMonth = perDay * DAYS_PER_MONTH;
  const change = changePercent(perDay, summary.previousPerDay);
  return (
    <View>
      <Band>
        <Text style={[ui.body, ui.strong]}>Average over the last {summary.windowDays} days</Text>
        <View style={{ flexDirection: "row", alignItems: "flex-end", flexWrap: "wrap", gap: 10 }}>
          <Register wheels={wheels(perDay)} label={`${formatKwh(perDay)} a day`} />
          <Text
            style={{ fontSize: 22, fontWeight: "800", color: colors.ink, paddingBottom: 4 }}
            accessibilityRole="header"
          >
            kWh a day
          </Text>
        </View>
        <Text style={ui.body}>
          About <Text style={ui.strong}>{formatKwh(perMonth)}</Text> and{" "}
          <Text style={ui.strong}>{formatMoney(cost(perMonth, DAYS_PER_MONTH, tariff), tariff)}</Text> a month
          at your tariff.
        </Text>
        {change !== null ? <ChangeTag change={change} /> : null}
      </Band>
      <Body>
        <Section title="Between readings">
          <Chart intervals={summary.intervals.slice(-CHART_BARS)} average={perDay} />
        </Section>
        <ReadingList data={data} confirming={confirming} onDelete={remove} />
      </Body>
    </View>
  );
}

/** More use is red, less is green. The arrow and the words say it too, not just the colour. */
function ChangeTag({ change }: { change: number }) {
  const same = change === 0;
  const background = same ? colors.ink : change > 0 ? colors.more : colors.less;
  const text = same
    ? "The same as the 30 days before"
    : `${change > 0 ? "▲" : "▼"} ${Math.abs(change)}% ${change > 0 ? "more" : "less"} than the 30 days before`;
  return (
    <View
      style={{
        alignSelf: "flex-start",
        backgroundColor: background,
        borderRadius: 4,
        paddingVertical: 6,
        paddingHorizontal: 10,
      }}
    >
      <Text style={{ color: colors.paper, fontSize: 15, fontWeight: "800" }}>{text}</Text>
    </View>
  );
}

function Chart({ intervals, average }: { intervals: readonly Interval[]; average: number }) {
  const max = Math.max(average, ...intervals.map((i) => i.perDay));
  const scale = (v: number) => Math.max(4, ((CHART_HEIGHT - 44) * v) / max);
  const description = intervals
    .map((i) => `${shortDate(i.from)} to ${shortDate(i.to)}: ${formatKwh(i.perDay)} a day`)
    .join(". ");
  return (
    <View style={{ gap: 8 }}>
      <Text style={ui.muted}>kWh a day for each stretch between two readings. The newest is yellow.</Text>
      <View
        style={{ height: CHART_HEIGHT, justifyContent: "flex-end" }}
        accessible
        accessibilityLabel={description}
      >
        {/* The average, as a dashed line across the bars. */}
        <View
          style={{
            position: "absolute",
            left: 0,
            right: 0,
            bottom: 20 + scale(average),
            borderTopWidth: 2,
            borderStyle: "dashed",
            borderColor: colors.muted,
          }}
        />
        <Text
          style={[
            ui.muted,
            { position: "absolute", right: 0, bottom: 24 + scale(average), fontSize: 12, fontWeight: "700" },
          ]}
        >
          average {average.toFixed(1)}
        </Text>
        <View style={{ flexDirection: "row", alignItems: "flex-end", gap: 8 }}>
          {intervals.map((interval, i) => {
            const latest = i === intervals.length - 1;
            return (
              <View key={interval.to} style={{ flex: 1, maxWidth: 64, alignItems: "center", gap: 4 }}>
                <Text
                  style={{
                    fontSize: 13,
                    fontWeight: "700",
                    color: colors.ink,
                    fontVariant: ["tabular-nums"],
                  }}
                >
                  {interval.perDay.toFixed(1)}
                </Text>
                <View
                  style={{
                    width: "100%",
                    height: scale(interval.perDay),
                    backgroundColor: latest ? colors.band : colors.ink,
                    borderWidth: latest ? 2 : 0,
                    borderColor: colors.ink,
                    borderTopLeftRadius: 3,
                    borderTopRightRadius: 3,
                  }}
                />
                <Text style={[ui.muted, { fontSize: 12 }]} numberOfLines={1}>
                  {shortDate(interval.to)}
                </Text>
              </View>
            );
          })}
        </View>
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
  // What each reading added since the one before, by the reading's date.
  const used = new Map(toIntervals(data.readings).map((i) => [i.to, i]));
  return (
    <Section title="Your readings">
      {newestFirst.map((reading) => {
        const since = used.get(reading.takenOn);
        const asking = confirming === reading.id;
        return (
          <View
            key={reading.id}
            style={{ gap: 8, paddingBottom: 12, borderBottomWidth: 1, borderBottomColor: colors.line }}
          >
            <View style={[ui.row, { justifyContent: "space-between", flexWrap: "wrap" }]}>
              <View style={{ gap: 2 }}>
                <Text style={[ui.body, ui.strong]}>
                  {shortDate(reading.takenOn)} {reading.takenOn.slice(0, 4)}
                </Text>
                <Text style={ui.muted}>
                  {since
                    ? `${formatKwh(since.kwh)} in ${since.days} ${since.days === 1 ? "day" : "days"}`
                    : "First reading"}
                </Text>
              </View>
              <Register
                wheels={wheels(reading.value, 6, Number.isInteger(reading.value) ? 0 : 1)}
                label={`${reading.value} kWh`}
                size="small"
              />
            </View>
            <Pressable
              style={pressable([
                ui.chip,
                { alignSelf: "flex-start", borderColor: asking ? colors.more : colors.line },
              ])}
              onPress={() => onDelete(reading.id)}
              accessibilityRole="button"
              accessibilityLabel={
                asking
                  ? `Confirm deleting the ${reading.takenOn} reading`
                  : `Delete the ${reading.takenOn} reading`
              }
            >
              <Text style={[ui.chipText, asking ? { color: colors.more } : null]}>
                {asking ? "Tap again to delete" : "Delete"}
              </Text>
            </Pressable>
          </View>
        );
      })}
    </Section>
  );
}
