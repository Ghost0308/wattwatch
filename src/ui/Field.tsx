import { Text, TextInput, type TextInputProps, View } from "react-native";
import { ui } from "./theme";

interface FieldProps extends Pick<TextInputProps, "keyboardType" | "placeholder" | "maxLength"> {
  readonly label: string;
  readonly hint?: string;
  readonly value: string;
  readonly onChange: (text: string) => void;
}

/** A labelled text input. The label is also the input's accessible name. */
export function Field({ label, hint, value, onChange, ...input }: FieldProps) {
  return (
    <View style={{ gap: 4 }}>
      <Text style={ui.label}>{label}</Text>
      <TextInput
        style={ui.input}
        value={value}
        onChangeText={onChange}
        accessibilityLabel={label}
        accessibilityHint={hint}
        autoCorrect={false}
        {...input}
      />
      {hint ? <Text style={ui.muted}>{hint}</Text> : null}
    </View>
  );
}
