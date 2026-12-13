import { useState } from "react";
import { Pressable, Text, View } from "react-native";
import { addAppliance, deleteAppliance } from "../db/store";
import { breakdown, PRESETS } from "../lib/appliances";
import { parseAppliance } from "../lib/forms";
import { cost, DAYS_PER_MONTH, formatKwh, formatMoney } from "../lib/tariff";
import { summarize } from "../lib/usage";
import { Field } from "./Field";
import { Band, Body, Section } from "./Layout";
import { colors, pressable, ui } from "./theme";
import type { HomeData } from "./useHomeData";
import { useSubmit } from "./useSubmit";

// Shades for the split bar, darkest for the biggest share. The part the list
// doesn't explain stays white, so it reads as "unknown" rather than as a thing.
const SHADES = ["#111111", "#3D3F3E", "#626563", "#878A88", "#A9ACAA"];

export function AppliancesScreen({ data }: { data: HomeData }) {
  const measured = summarize(data.readings).perDay;
  const result = breakdown(data.appliances, measured);
  const [name, setName] = useState("");
  const [watts, setWatts] = useState("");
  const [hours, setHours] = useState("");
  const [days, setDays] = useState("7");
  const [error, setError] = useState<string | null>(null);
  const submit = useSubmit();

  const fillFromPreset = (index: number) => {
    const preset = PRESETS[index];
    if (!preset) return;
    setName(preset.name);
    setWatts(String(preset.watts));
    setHours(String(preset.hoursPerDay));
    setDays(String(preset.daysPerWeek));
    setError(null);
  };

  const save = () =>
    submit.run(async () => {
      const parsed = parseAppliance(name, watts, hours, days);
      if (!parsed.ok) {
        setError(parsed.error);
        return;
      }
      // Clear the form straight away, so anything typed while this saves isn't wiped afterwards.
      const typed = { name, watts, hours, days };
      setName("");
      setWatts("");
      setHours("");
      setDays("7");
      setError(null);
      try {
        await addAppliance(data.db, parsed.value);
        await data.reload();
      } catch {
        setName(typed.name);
        setWatts(typed.watts);
        setHours(typed.hours);
        setDays(typed.days);
        setError("That appliance couldn't be saved. Please try again.");
      }
    });

  const remove = async (id: number) => {
    await deleteAppliance(data.db, id);
    await data.reload();
  };

  const withShare = result.items.filter((item) => item.share !== null);
  const explained = withShare.reduce((sum, item) => sum + (item.share ?? 0), 0);

  return (
    <View>
      <Band>
        <Text style={ui.title} accessibilityRole="header">
          Where it might go
        </Text>
        <Text style={ui.body}>
          Estimates from each appliance's power and how long it runs, next to what your meter measured.
          They're rough, but they show which things are worth looking at.
        </Text>
        {measured !== null && withShare.length > 0 ? (
          <View style={{ gap: 6 }}>
            <View
              style={{
                flexDirection: "row",
                height: 22,
                borderWidth: 2,
                borderColor: colors.ink,
                backgroundColor: colors.paper,
              }}
              accessible
              accessibilityLabel={`${withShare
                .map((item) => `${item.appliance.name} ${Math.round((item.share ?? 0) * 100)}%`)
                .join(", ")}. ${Math.max(0, Math.round((1 - explained) * 100))}% isn't on your list.`}
            >
              {withShare.map((item, i) => (
                <View
                  key={item.appliance.id}
                  style={{
                    width: `${Math.min(100, (item.share ?? 0) * 100)}%`,
                    backgroundColor: SHADES[i % SHADES.length],
                    borderRightWidth: 1,
                    borderRightColor: colors.band,
                  }}
                />
              ))}
            </View>
            <Text style={[ui.body, ui.strong]}>
              Your meter measured {formatKwh(measured * DAYS_PER_MONTH)} a month.
            </Text>
          </View>
        ) : null}
      </Band>
      <Body>
        <Section title="Your appliances">
          {result.items.length === 0 ? (
            <Text style={ui.body}>
              Nothing yet. Add an appliance below, or start from one of the common ones.
            </Text>
          ) : (
            result.items.map(({ appliance, perDay, share }, i) => (
              <View
                key={appliance.id}
                style={{ gap: 8, paddingBottom: 12, borderBottomWidth: 1, borderBottomColor: colors.line }}
              >
                <View style={[ui.row, { alignItems: "flex-start" }]}>
                  {share !== null ? (
                    <View
                      style={{
                        width: 14,
                        height: 14,
                        marginTop: 4,
                        backgroundColor: SHADES[i % SHADES.length],
                      }}
                    />
                  ) : null}
                  <View style={{ flex: 1, gap: 2 }}>
                    <Text style={[ui.body, ui.strong]}>{appliance.name}</Text>
                    <Text style={ui.muted}>
                      {formatKwh(perDay * DAYS_PER_MONTH)} a month,{" "}
                      {formatMoney(cost(perDay * DAYS_PER_MONTH, 0, data.tariff), data.tariff)}
                    </Text>
                  </View>
                  {share !== null ? (
                    <Text
                      style={{
                        fontSize: 26,
                        fontWeight: "800",
                        color: colors.ink,
                        fontVariant: ["tabular-nums"],
                      }}
                      accessibilityLabel={`${Math.round(share * 100)}% of your use`}
                    >
                      {Math.round(share * 100)}%
                    </Text>
                  ) : null}
                </View>
                <Pressable
                  style={pressable([ui.chip, { alignSelf: "flex-start" }])}
                  onPress={() => remove(appliance.id)}
                  accessibilityRole="button"
                  accessibilityLabel={`Remove ${appliance.name}`}
                >
                  <Text style={ui.chipText}>Remove</Text>
                </Pressable>
              </View>
            ))
          )}
          {result.unexplainedPerDay !== null && result.items.length > 0 ? (
            <Text style={ui.body}>
              {result.unexplainedPerDay >= 0
                ? `${formatKwh(result.unexplainedPerDay * DAYS_PER_MONTH)} a month isn't covered by this list. Heating, hot water and things left on standby are the usual suspects.`
                : "This list adds up to more than your meter measured, so some hours or wattages are probably too high."}
            </Text>
          ) : null}
          {measured === null && result.items.length > 0 ? (
            <Text style={ui.muted}>Add two meter readings to see what share of your use each one is.</Text>
          ) : null}
        </Section>

        <Section title="Add an appliance">
          <Text style={ui.muted}>Start from a common one and adjust it:</Text>
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
            {PRESETS.map((preset, index) => (
              <Pressable
                key={preset.name}
                style={pressable(ui.chip)}
                onPress={() => fillFromPreset(index)}
                accessibilityRole="button"
                accessibilityLabel={`Fill in ${preset.name}`}
              >
                <Text style={ui.chipText}>{preset.name}</Text>
              </Pressable>
            ))}
          </View>
          <Field label="Name" value={name} onChange={setName} maxLength={40} />
          <Field
            label="Power in watts"
            hint="Usually on a label on the back or underneath."
            value={watts}
            onChange={setWatts}
            keyboardType="decimal-pad"
            maxLength={6}
          />
          <View style={{ flexDirection: "row", gap: 12 }}>
            <View style={{ flex: 1 }}>
              <Field
                label="Hours on, per day used"
                value={hours}
                onChange={setHours}
                keyboardType="decimal-pad"
                maxLength={5}
              />
            </View>
            <View style={{ flex: 1 }}>
              <Field
                label="Days used per week"
                value={days}
                onChange={setDays}
                keyboardType="number-pad"
                maxLength={1}
              />
            </View>
          </View>
          {error ? (
            <Text style={ui.error} accessibilityRole="alert">
              {error}
            </Text>
          ) : null}
          <Pressable
            style={pressable([ui.button, submit.busy ? { opacity: 0.6 } : {}])}
            onPress={save}
            disabled={submit.busy}
            accessibilityRole="button"
            accessibilityState={{ disabled: submit.busy }}
          >
            <Text style={ui.buttonText}>Add appliance</Text>
          </Pressable>
        </Section>
      </Body>
    </View>
  );
}
