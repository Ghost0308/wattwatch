import { useState } from "react";
import { Pressable, Text, View } from "react-native";
import { addReading } from "../db/store";
import { today } from "../lib/dates";
import { parseReading } from "../lib/forms";
import { Field } from "./Field";
import { ui } from "./theme";
import type { HomeData } from "./useHomeData";
import { useSubmit } from "./useSubmit";

export function AddReadingScreen({ data, onSaved }: { data: HomeData; onSaved: () => void }) {
  const [date, setDate] = useState(today());
  const [value, setValue] = useState("");
  const [error, setError] = useState<string | null>(null);
  const submit = useSubmit();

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

  return (
    <View style={ui.screen}>
      <View style={ui.card}>
        <Text style={ui.heading} accessibilityRole="header">
          Add a meter reading
        </Text>
        <Text style={ui.muted}>
          Use the kWh number on your electricity meter. If some digits are in red or set apart after a gap,
          leave them out.
        </Text>
        <Field label="Date (YYYY-MM-DD)" value={date} onChange={setDate} maxLength={10} />
        <Field
          label="Meter reading in kWh"
          value={value}
          onChange={setValue}
          keyboardType="decimal-pad"
          maxLength={12}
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
          <Text style={ui.buttonText}>{submit.busy ? "Saving…" : "Save reading"}</Text>
        </Pressable>
      </View>
    </View>
  );
}
