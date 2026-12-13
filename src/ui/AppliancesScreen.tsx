import { useState } from "react";
import { Pressable, Text, View } from "react-native";
import { addAppliance, deleteAppliance } from "../db/store";
import { breakdown, PRESETS } from "../lib/appliances";
import { parseAppliance } from "../lib/forms";
import { cost, DAYS_PER_MONTH, formatKwh, formatMoney } from "../lib/tariff";
import { summarize } from "../lib/usage";
import { Field } from "./Field";
import { colors, ui } from "./theme";
import type { HomeData } from "./useHomeData";
import { useSubmit } from "./useSubmit";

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

  return (
    <View style={ui.screen}>
      <View style={ui.card}>
        <Text style={ui.heading} accessibilityRole="header">
          Where it might go
        </Text>
        <Text style={ui.muted}>
          Estimates from each appliance's power and how long it runs, next to what your meter measured.
          They're rough, but they show which things are worth looking at.
        </Text>
        {result.items.length === 0 ? (
          <Text style={ui.body}>Add an appliance below, or start from one of the common ones.</Text>
        ) : (
          result.items.map(({ appliance, perDay, share }) => (
            <View key={appliance.id} style={{ gap: 4 }}>
              <View style={[ui.row, { justifyContent: "space-between" }]}>
                <Text style={[ui.body, { flex: 1 }]}>
                  {appliance.name}: {formatKwh(perDay * DAYS_PER_MONTH)} a month,{" "}
                  {formatMoney(cost(perDay * DAYS_PER_MONTH, 0, data.tariff), data.tariff)}
                  {share !== null ? ` (${Math.round(share * 100)}% of your use)` : ""}
                </Text>
                <Pressable
                  style={ui.secondaryButton}
                  onPress={() => remove(appliance.id)}
                  accessibilityRole="button"
                  accessibilityLabel={`Remove ${appliance.name}`}
                >
                  <Text style={ui.secondaryText}>Remove</Text>
                </Pressable>
              </View>
              {share !== null ? (
                <View style={{ height: 6, backgroundColor: colors.accentSoft, borderRadius: 3 }}>
                  <View
                    style={{
                      height: 6,
                      width: `${Math.min(100, share * 100)}%`,
                      backgroundColor: colors.bar,
                      borderRadius: 3,
                    }}
                  />
                </View>
              ) : null}
            </View>
          ))
        )}
        {result.unexplainedPerDay !== null && result.items.length > 0 ? (
          <Text style={ui.muted}>
            {result.unexplainedPerDay >= 0
              ? `${formatKwh(result.unexplainedPerDay * DAYS_PER_MONTH)} a month isn't covered by this list. Heating, hot water and things left on standby are the usual suspects.`
              : "This list adds up to more than your meter measured, so some hours or wattages are probably too high."}
          </Text>
        ) : null}
      </View>

      <View style={ui.card}>
        <Text style={ui.heading}>Add an appliance</Text>
        <Text style={ui.muted}>Start from a common one and adjust it:</Text>
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
          {PRESETS.map((preset, index) => (
            <Pressable
              key={preset.name}
              style={ui.secondaryButton}
              onPress={() => fillFromPreset(index)}
              accessibilityRole="button"
              accessibilityLabel={`Fill in ${preset.name}`}
            >
              <Text style={ui.secondaryText}>{preset.name}</Text>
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
        <Field
          label="Hours on, per day used"
          value={hours}
          onChange={setHours}
          keyboardType="decimal-pad"
          maxLength={5}
        />
        <Field
          label="Days used per week"
          value={days}
          onChange={setDays}
          keyboardType="number-pad"
          maxLength={1}
        />
        {error ? (
          <Text style={ui.error} accessibilityRole="alert">
            {error}
          </Text>
        ) : null}
        <Pressable
          style={[ui.button, submit.busy ? { opacity: 0.6 } : null]}
          onPress={save}
          disabled={submit.busy}
          accessibilityRole="button"
          accessibilityState={{ disabled: submit.busy }}
        >
          <Text style={ui.buttonText}>Add appliance</Text>
        </Pressable>
      </View>
    </View>
  );
}
