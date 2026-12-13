import { useState } from "react";
import { Pressable, Text, View } from "react-native";
import { addReading } from "../db/store";
import { shortDate, today } from "../lib/dates";
import { parseReading } from "../lib/forms";
import { dayBefore, previewReading, typedWheels } from "../lib/register";
import { formatKwh } from "../lib/tariff";
import { Field } from "./Field";
import { Band, Body } from "./Layout";
import { Register } from "./Register";
import { colors, pressable, ui } from "./theme";
import type { HomeData } from "./useHomeData";
import { useSubmit } from "./useSubmit";

export function AddReadingScreen({ data, onSaved }: { data: HomeData; onSaved: () => void }) {
  const now = today();
  const [date, setDate] = useState(now);
  const [value, setValue] = useState("");
  const [error, setError] = useState<string | null>(null);
  const submit = useSubmit();
  const preview = previewReading(date, value, data.readings);

  const save = () =>
    submit.run(async () => {
      const parsed = parseReading(date, value, data.readings, today());
      if (!parsed.ok) {
        setError(parsed.error);
        return;
      }
      try {
        await addReading(data.db, parsed.value);
        await data.reload();
        setValue("");
        setError(null);
        onSaved();
      } catch {
        setError("That reading couldn't be saved. Please try again.");
      }
    });

  const dateChoices = [
    { label: "Today", date: now },
    { label: "Yesterday", date: dayBefore(now) },
  ];

  return (
    <View>
      <Band>
        <Text style={ui.title} accessibilityRole="header">
          Add a meter reading
        </Text>
        {/* Mirrors what's typed below, so it can be checked against the meter at a glance. */}
        <Register wheels={typedWheels(value)} label={value ? `${value} kWh` : "No reading typed yet"} />
        <Text style={ui.body}>
          Copy the kWh number from your electricity meter. If some digits are red or set apart after a gap,
          leave them out.
        </Text>
      </Band>
      <Body>
        <View style={{ gap: 16 }}>
          <Field
            label="Meter reading in kWh"
            value={value}
            onChange={setValue}
            keyboardType="decimal-pad"
            maxLength={12}
            placeholder="For example 13502"
            big
          />
          <View style={{ gap: 8 }}>
            <Field label="Date (YYYY-MM-DD)" value={date} onChange={setDate} maxLength={10} />
            <View style={{ flexDirection: "row", gap: 8 }}>
              {dateChoices.map((choice) => {
                const chosen = date === choice.date;
                return (
                  <Pressable
                    key={choice.label}
                    style={pressable([
                      ui.chip,
                      chosen ? { borderColor: colors.ink, backgroundColor: colors.band } : {},
                    ])}
                    onPress={() => setDate(choice.date)}
                    accessibilityRole="button"
                    accessibilityState={{ selected: chosen }}
                    accessibilityLabel={`Use ${choice.label.toLowerCase()}'s date`}
                  >
                    <Text style={ui.chipText}>{choice.label}</Text>
                  </Pressable>
                );
              })}
            </View>
          </View>
          {preview ? (
            <Text style={ui.body}>
              Since {shortDate(preview.since.takenOn)}:{" "}
              <Text style={ui.strong}>
                {formatKwh(preview.kwh)} in {preview.days} {preview.days === 1 ? "day" : "days"}
              </Text>
              , about {formatKwh(preview.perDay)} a day.
            </Text>
          ) : null}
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
            <Text style={ui.buttonText}>{submit.busy ? "Saving…" : "Save reading"}</Text>
          </Pressable>
        </View>
      </Body>
    </View>
  );
}
