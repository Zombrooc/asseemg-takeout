import { TextInput } from "@/lib/primitives";
import type { TextInputProps } from "react-native";
import { StyleSheet } from "react-native";
import { semanticLightTokens } from "@/theme/tokens";

export function Input({ className, style, ...props }: TextInputProps & { className?: string }) {
  return <TextInput {...props} className={className} placeholderTextColor={props.placeholderTextColor ?? semanticLightTokens.textTertiary} style={[styles.input, style]} />;
}

const styles = StyleSheet.create({ input: { minHeight: 44, paddingHorizontal: 12, paddingVertical: 10, borderWidth: 1, borderColor: semanticLightTokens.border, borderRadius: 8, backgroundColor: semanticLightTokens.card, color: semanticLightTokens.foreground, fontSize: 16 } });
