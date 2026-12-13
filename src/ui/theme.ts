import { StyleSheet } from "react-native";

// Colours picked for contrast: body text on the background is above 12:1, and
// the accent and danger colours used for text are above 4.5:1 on white.
export const colors = {
  background: "#F5F7F4",
  surface: "#FFFFFF",
  text: "#14201A",
  muted: "#4F5D55",
  border: "#D5DDD8",
  accent: "#1B6B45",
  accentSoft: "#DCEFE3",
  danger: "#A3261A",
  bar: "#2F8F5E",
} as const;

export const ui = StyleSheet.create({
  screen: { padding: 16, gap: 16 },
  card: {
    backgroundColor: colors.surface,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 16,
    gap: 8,
  },
  title: { fontSize: 22, fontWeight: "700", color: colors.text },
  heading: { fontSize: 17, fontWeight: "700", color: colors.text },
  body: { fontSize: 15, color: colors.text, lineHeight: 21 },
  muted: { fontSize: 14, color: colors.muted, lineHeight: 20 },
  big: { fontSize: 30, fontWeight: "700", color: colors.text },
  label: { fontSize: 14, fontWeight: "600", color: colors.text },
  input: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 16,
    color: colors.text,
    backgroundColor: colors.surface,
  },
  button: {
    backgroundColor: colors.accent,
    borderRadius: 8,
    paddingVertical: 12,
    paddingHorizontal: 16,
    alignItems: "center",
    minHeight: 44,
    justifyContent: "center",
  },
  buttonText: { color: "#FFFFFF", fontSize: 16, fontWeight: "700" },
  secondaryButton: {
    borderRadius: 8,
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderWidth: 1,
    borderColor: colors.border,
    minHeight: 44,
    justifyContent: "center",
  },
  secondaryText: { color: colors.text, fontSize: 14, fontWeight: "600" },
  error: { color: colors.danger, fontSize: 14, fontWeight: "600" },
  row: { flexDirection: "row", alignItems: "center", gap: 12 },
});
