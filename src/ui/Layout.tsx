import type { ReactNode } from "react";
import { Text, View } from "react-native";
import { colors, MAX_WIDTH, ui } from "./theme";

/** The yellow band at the top of each screen. It runs on from the app header. */
export function Band({ children }: { children: ReactNode }) {
  return (
    <View style={{ backgroundColor: colors.band, borderBottomWidth: 2, borderBottomColor: colors.ink }}>
      <View
        style={{
          width: "100%",
          maxWidth: MAX_WIDTH,
          alignSelf: "center",
          padding: 16,
          paddingBottom: 24,
          gap: 10,
        }}
      >
        {children}
      </View>
    </View>
  );
}

/** The rest of the screen, under the band. */
export function Body({ children }: { children: ReactNode }) {
  return (
    <View
      style={{
        width: "100%",
        maxWidth: MAX_WIDTH,
        alignSelf: "center",
        padding: 16,
        paddingBottom: 40,
        gap: 28,
      }}
    >
      {children}
    </View>
  );
}

/** A titled part of a screen, set off by a heavy rule rather than a box. */
export function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <View style={{ borderTopWidth: 2, borderTopColor: colors.ink, paddingTop: 12, gap: 12 }}>
      <Text style={ui.heading} accessibilityRole="header">
        {title}
      </Text>
      {children}
    </View>
  );
}
