import { useEffect, useState } from "react";
import { Pressable, Text, View } from "react-native";
import { saveTariff } from "../db/store";
import { parseTariff } from "../lib/forms";
import { Field } from "./Field";
import { colors, ui } from "./theme";
import type { HomeData } from "./useHomeData";

export function SettingsScreen({ data }: { data: HomeData }) {
  const { tariff } = data;
  const [unitRate, setUnitRate] = useState(String(tariff.unitRate));
  const [standing, setStanding] = useState(String(tariff.standingCharge));
  const [currency, setCurrency] = useState(tariff.currency);
  const [message, setMessage] = useState<{ text: string; error: boolean } | null>(null);

  // Show the saved values once they've loaded.
  useEffect(() => {
    setUnitRate(String(tariff.unitRate));
    setStanding(String(tariff.standingCharge));
    setCurrency(tariff.currency);
  }, [tariff]);

  const save = async () => {
    const parsed = parseTariff(unitRate, standing, currency);
    if (!parsed.ok) {
      setMessage({ text: parsed.error, error: true });
      return;
    }
    await saveTariff(data.db, parsed.value);
    await data.reload();
    setMessage({ text: "Saved.", error: false });
  };

  return (
    <View style={ui.screen}>
      <View style={ui.card}>
        <Text style={ui.heading} accessibilityRole="header">
          Your tariff
        </Text>
        <Text style={ui.muted}>Both numbers are on your electricity bill.</Text>
        <Field
          label="Price per kWh"
          value={unitRate}
          onChange={setUnitRate}
          keyboardType="decimal-pad"
          maxLength={8}
        />
        <Field
          label="Standing charge per day"
          hint="The fixed daily amount. Use 0 if your bill doesn't have one."
          value={standing}
          onChange={setStanding}
          keyboardType="decimal-pad"
          maxLength={8}
        />
        <Field label="Currency symbol" value={currency} onChange={setCurrency} maxLength={4} />
        {message ? (
          <Text
            style={message.error ? ui.error : [ui.body, { color: colors.accent }]}
            accessibilityRole="alert"
          >
            {message.text}
          </Text>
        ) : null}
        <Pressable style={ui.button} onPress={save} accessibilityRole="button">
          <Text style={ui.buttonText}>Save tariff</Text>
        </Pressable>
      </View>
      <View style={ui.card}>
        <Text style={ui.heading}>Your data</Text>
        <Text style={ui.body}>
          Everything stays on this device. wattwatch has no account, no server and no analytics, and nothing
          you enter is sent anywhere.
        </Text>
      </View>
    </View>
  );
}
