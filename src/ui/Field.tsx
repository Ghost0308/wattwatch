import { useState } from "react";
import { Text, TextInput, type TextInputProps, View } from "react-native";
import { colors, ui } from "./theme";

interface FieldProps extends Pick<TextInputProps, "keyboardType" | "placeholder" | "maxLength"> {
  readonly label: string;
  readonly hint?: string;
  readonly value: string;
  readonly onChange: (text: string) => void;
  /** Large digits, for the meter reading itself. */
  readonly big?: boolean;
}

/** A labelled text input. The label is also the input's accessible name. */
export function Field({ label, hint, value, onChange, big, ...input }: FieldProps) {
  const [focused, setFocused] = useState(false);
  return (
    <View style={{ gap: 6 }}>
      <Text style={ui.label}>{label}</Text>
      <TextInput
        style={[ui.input, big ? ui.bigInput : null, focused ? { borderColor: colors.focus } : null]}
        value={value}
        onChangeText={onChange}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        accessibilityLabel={label}
        accessibilityHint={hint}
        autoCorrect={false}
        placeholderTextColor={colors.muted}
        {...input}
      />
      {hint ? <Text style={ui.muted}>{hint}</Text> : null}
    </View>
  );
}
