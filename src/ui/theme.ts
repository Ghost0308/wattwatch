import { Platform, type PressableStateCallbackType, StyleSheet, type ViewStyle } from "react-native";

// wattwatch looks like the thing you read it from: an electricity meter. Numbers
// sit on black digit wheels with the tenths on a red one, and the top band is the
// safety yellow of electrical labels. Colour otherwise only means something: red
// for using more, green for using less.
//
// Contrast: body text on the page is above 12:1, muted text above 6:1, and black
// on the yellow band above 11:1.
export const colors = {
  page: "#F2F2EE",
  paper: "#FFFFFF",
  ink: "#16181A",
  muted: "#565C57",
  line: "#D6D8D2",
  band: "#F5C400",
  wheel: "#111111",
  wheelEdge: "#3A3A3A",
  wheelText: "#FFFFFF",
  tenths: "#C8102E",
  more: "#B3261E",
  less: "#1D7A3E",
  focus: "#1F5FD1",
} as const;

export const MAX_WIDTH = 640;

// On the web, Pressable reports focus after a mouse click too. The ring is only
// for keyboard users, so track which was used last, like :focus-visible does.
let usingKeyboard = false;
if (Platform.OS === "web" && typeof document !== "undefined") {
  document.addEventListener(
    "keydown",
    () => {
      usingKeyboard = true;
    },
    true,
  );
  document.addEventListener(
    "pointerdown",
    () => {
      usingKeyboard = false;
    },
    true,
  );
}

/** A visible focus ring for keyboard users on the web, and a pressed state everywhere. */
export function pressable(base: ViewStyle | ViewStyle[]) {
  return ({ pressed, focused }: PressableStateCallbackType & { focused?: boolean }): ViewStyle[] => {
    const out: ViewStyle[] = Array.isArray(base) ? [...base] : [base];
    if (pressed) out.push({ opacity: 0.75 });
    if (focused && usingKeyboard) {
      out.push({
        outlineColor: colors.focus,
        outlineStyle: "solid",
        outlineWidth: 3,
        outlineOffset: 2,
      } as ViewStyle);
    }
    return out;
  };
}

export const ui = StyleSheet.create({
  title: { fontSize: 28, fontWeight: "800", color: colors.ink, letterSpacing: -0.5 },
  heading: { fontSize: 18, fontWeight: "800", color: colors.ink },
  body: { fontSize: 16, color: colors.ink, lineHeight: 23 },
  muted: { fontSize: 14, color: colors.muted, lineHeight: 20 },
  strong: { fontWeight: "700" },
  label: { fontSize: 15, fontWeight: "700", color: colors.ink },
  input: {
    borderWidth: 2,
    borderColor: colors.ink,
    borderRadius: 6,
    paddingHorizontal: 12,
    paddingVertical: 11,
    fontSize: 18,
    color: colors.ink,
    backgroundColor: colors.paper,
  },
  bigInput: { fontSize: 28, fontWeight: "700", fontVariant: ["tabular-nums"], letterSpacing: 2 },
  button: {
    backgroundColor: colors.band,
    borderWidth: 2,
    borderColor: colors.ink,
    borderRadius: 6,
    paddingVertical: 12,
    paddingHorizontal: 18,
    alignItems: "center",
    justifyContent: "center",
    minHeight: 50,
  },
  buttonText: { color: colors.ink, fontSize: 17, fontWeight: "800" },
  darkButton: {
    backgroundColor: colors.ink,
    borderRadius: 6,
    paddingVertical: 12,
    paddingHorizontal: 18,
    alignItems: "center",
    justifyContent: "center",
    minHeight: 50,
    alignSelf: "flex-start",
  },
  darkButtonText: { color: colors.paper, fontSize: 17, fontWeight: "800" },
  chip: {
    borderRadius: 6,
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderWidth: 2,
    borderColor: colors.line,
    backgroundColor: colors.paper,
    minHeight: 44,
    justifyContent: "center",
  },
  chipText: { color: colors.ink, fontSize: 15, fontWeight: "700" },
  error: { color: colors.more, fontSize: 15, fontWeight: "700" },
  row: { flexDirection: "row", alignItems: "center", gap: 12 },
});
