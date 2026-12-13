import { SQLiteProvider } from "expo-sqlite";
import { StatusBar } from "expo-status-bar";
import { useState } from "react";
import { Platform, Pressable, ScrollView, Text, View } from "react-native";
import { migrate } from "./src/db/store";
import { AddReadingScreen } from "./src/ui/AddReadingScreen";
import { AppliancesScreen } from "./src/ui/AppliancesScreen";
import { SettingsScreen } from "./src/ui/SettingsScreen";
import { colors, MAX_WIDTH, pressable, ui } from "./src/ui/theme";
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
    <View style={{ flex: 1, backgroundColor: colors.page }}>
      <View style={{ backgroundColor: colors.band, paddingTop: Platform.OS === "web" ? 0 : 44 }}>
        <View
          style={{
            width: "100%",
            maxWidth: MAX_WIDTH,
            alignSelf: "center",
            paddingHorizontal: 16,
            paddingTop: 14,
            flexDirection: "row",
            alignItems: "center",
            gap: 8,
          }}
        >
          {/* Three little wheels, the meter's register, as the mark. */}
          <View
            style={{ flexDirection: "row", gap: 2 }}
            accessibilityElementsHidden
            importantForAccessibility="no-hide-descendants"
          >
            {[
              { key: "hundreds", color: colors.wheel },
              { key: "units", color: colors.wheel },
              { key: "tenths", color: colors.tenths },
            ].map((w) => (
              <View key={w.key} style={{ width: 7, height: 14, borderRadius: 2, backgroundColor: w.color }} />
            ))}
          </View>
          <Text style={{ fontSize: 20, fontWeight: "800", color: colors.ink, letterSpacing: -0.3 }}>
            wattwatch
          </Text>
        </View>
      </View>
      <ScrollView style={{ flex: 1 }} contentContainerStyle={{ flexGrow: 1 }}>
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
          borderTopWidth: 2,
          borderTopColor: colors.ink,
          backgroundColor: colors.paper,
          paddingBottom: Platform.OS === "ios" ? 24 : 0,
        }}
      >
        <View style={{ flexDirection: "row", width: "100%", maxWidth: MAX_WIDTH, alignSelf: "center" }}>
          {TABS.map((item) => {
            const selected = item.key === tab;
            return (
              <Pressable
                key={item.key}
                onPress={() => setTab(item.key)}
                accessibilityRole="tab"
                accessibilityState={{ selected }}
                style={pressable({
                  flex: 1,
                  paddingTop: 12,
                  paddingBottom: 14,
                  alignItems: "center",
                  minHeight: 52,
                  borderTopWidth: 4,
                  borderTopColor: selected ? colors.ink : "transparent",
                  marginTop: -2,
                })}
              >
                <Text
                  style={{
                    fontSize: 14,
                    fontWeight: selected ? "800" : "600",
                    color: selected ? colors.ink : colors.muted,
                  }}
                >
                  {item.label}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>
    </View>
  );
}
