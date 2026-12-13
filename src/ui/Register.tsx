import { Text, View } from "react-native";
import type { Wheels } from "../lib/register";
import { colors } from "./theme";

const SIZES = {
  large: { width: 44, height: 62, font: 42, gap: 4, radius: 5 },
  medium: { width: 30, height: 42, font: 28, gap: 3, radius: 4 },
  small: { width: 17, height: 25, font: 16, gap: 2, radius: 3 },
} as const;

/**
 * A number on meter wheels: white digits on black, tenths on red, and unused
 * leading wheels dimmed. It's read out as one number, from `label`.
 */
export function Register({
  wheels,
  label,
  size = "large",
}: {
  wheels: Wheels;
  label: string;
  size?: keyof typeof SIZES;
}) {
  const s = SIZES[size];
  const wheel = (digit: string, key: string, background: string, dim: boolean) => (
    <View
      key={key}
      style={{
        width: s.width,
        height: s.height,
        borderRadius: s.radius,
        backgroundColor: background,
        alignItems: "center",
        justifyContent: "center",
        // A lighter edge top and bottom, like the drum of a wheel turning.
        borderTopWidth: 2,
        borderBottomWidth: 2,
        borderColor: background === colors.wheel ? colors.wheelEdge : "#E0465E",
      }}
    >
      <Text
        style={{
          color: colors.wheelText,
          fontSize: s.font,
          lineHeight: s.font * 1.15,
          fontWeight: "700",
          fontVariant: ["tabular-nums"],
          opacity: dim ? 0.35 : 1,
        }}
      >
        {digit}
      </Text>
    </View>
  );
  return (
    <View
      accessible
      accessibilityRole="image"
      accessibilityLabel={label}
      style={{ flexDirection: "row", gap: s.gap, alignSelf: "flex-start" }}
    >
      {wheels.whole.map((w, i) => wheel(w.digit, `w${i}`, colors.wheel, w.padding))}
      {wheels.tenths.length > 0 ? (
        // The decimal point, so 11.7 can't be read as 117.
        <View
          style={{
            width: Math.max(4, s.font / 7),
            height: Math.max(4, s.font / 7),
            borderRadius: s.font,
            backgroundColor: colors.ink,
            alignSelf: "flex-end",
            marginBottom: s.height * 0.12,
          }}
        />
      ) : null}
      {wheels.tenths.map((d, i) => wheel(d, `t${i}`, colors.tenths, false))}
    </View>
  );
}
