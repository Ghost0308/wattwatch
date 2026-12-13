import { SQLiteProvider } from "expo-sqlite";
import { StatusBar } from "expo-status-bar";
import { useState } from "react";
import { Platform, Pressable, ScrollView, Text, View } from "react-native";
import { migrate } from "./src/db/store";
import { AddReadingScreen } from "./src/ui/AddReadingScreen";
import { AppliancesScreen } from "./src/ui/AppliancesScreen";
import { SettingsScreen } from "./src/ui/SettingsScreen";
import { colors, ui } from "./src/ui/theme";
import { UsageScreen } from "./src/ui/UsageScreen";
import { useHomeData } from "./src/ui/useHomeData";

const TABS = [
  { key: "usage", label: "Usage" },
  { key: "add", label: "Add reading" },
  { key: "appliances", label: "Appliances" },
  { key: "settings", label: "Tariff" },
] as const;

type Tab = (typeof TABS)[number]["key"];

export default function App() {
  return (
    <SQLiteProvider databaseName="wattwatch.db" onInit={migrate}>
      <Home />
      <StatusBar style="dark" />
    </SQLiteProvider>
  );
}

function Home() {
  const data = useHomeData();
  const [tab, setTab] = useState<Tab>("usage");

  return (
    <View style={{ flex: 1, backgroundColor: colors.background, paddingTop: Platform.OS === "web" ? 0 : 48 }}>
      <View style={{ paddingHorizontal: 16, paddingTop: 16 }}>
        <Text style={ui.title} accessibilityRole="header">
          wattwatch
        </Text>
        <Text style={ui.muted}>Your electricity, from your own meter readings.</Text>
      </View>
      <ScrollView contentContainerStyle={{ maxWidth: 640, width: "100%", alignSelf: "center" }}>
        {!data.loaded ? (
          <Text style={[ui.muted, { padding: 16 }]}>Loading…</Text>
        ) : tab === "usage" ? (
          <UsageScreen data={data} onAddReading={() => setTab("add")} />
        ) : tab === "add" ? (
          <AddReadingScreen data={data} onSaved={() => setTab("usage")} />
        ) : tab === "appliances" ? (
          <AppliancesScreen data={data} />
        ) : (
          <SettingsScreen data={data} />
        )}
      </ScrollView>
      <View
        accessibilityRole="tablist"
        style={{
          flexDirection: "row",
          borderTopWidth: 1,
          borderTopColor: colors.border,
          backgroundColor: colors.surface,
          paddingBottom: Platform.OS === "ios" ? 24 : 0,
        }}
      >
        {TABS.map((item) => {
          const selected = item.key === tab;
          return (
            <Pressable
              key={item.key}
              onPress={() => setTab(item.key)}
              accessibilityRole="tab"
              accessibilityState={{ selected }}
              style={{ flex: 1, paddingVertical: 14, alignItems: "center", minHeight: 48 }}
            >
              <Text
                style={{
                  fontSize: 14,
                  fontWeight: selected ? "700" : "500",
                  color: selected ? colors.accent : colors.muted,
                }}
              >
                {item.label}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}
