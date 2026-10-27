import type { ReactNode } from "react";
import { Pressable, Text } from "@/lib/primitives";
import type { PressableProps, StyleProp, TextStyle, ViewStyle } from "react-native";
import { StyleSheet } from "react-native";
import { semanticLightTokens } from "@/theme/tokens";

type Color = "primary" | "secondary" | "success" | "warning" | "danger" | "default";
type Props = Omit<PressableProps, "children" | "style"> & { children?: ReactNode; color?: Color; variant?: Color; size?: "sm" | "md"; className?: string; style?: StyleProp<ViewStyle> };
function ChipLabel({ children, color = "default" }: { children?: ReactNode; color?: Color }) {
  return <Text style={[styles.label, color === "success" ? styles.successLabel : color === "warning" ? styles.warningLabel : color === "danger" ? styles.dangerLabel : color === "primary" ? styles.primaryLabel : null]}>{children}</Text>;
}
export function Chip({ children, color, variant, size = "md", className, style, ...props }: Props) {
  const selectedColor = color ?? variant ?? "secondary";
  const tone = selectedColor === "success" ? styles.success : selectedColor === "warning" ? styles.warning : selectedColor === "danger" ? styles.danger : selectedColor === "primary" ? styles.primary : styles.secondary;
  return <Pressable {...props} className={className} disabled={!props.onPress} style={[styles.base, size === "sm" ? styles.small : null, tone, style]}>{typeof children === "string" || typeof children === "number" ? <ChipLabel color={selectedColor}>{children}</ChipLabel> : children}</Pressable>;
}
Chip.Label = ChipLabel;
const styles = StyleSheet.create({
  base: { borderRadius: 999, paddingHorizontal: 10, paddingVertical: 5, alignSelf: "flex-start" },
  small: { paddingHorizontal: 8, paddingVertical: 3 },
  primary: { backgroundColor: "rgba(192,34,50,0.12)" }, secondary: { backgroundColor: "rgba(122,122,134,0.14)" }, success: { backgroundColor: "rgba(58,140,92,0.14)" }, warning: { backgroundColor: "rgba(200,120,0,0.16)" }, danger: { backgroundColor: "rgba(192,34,50,0.14)" },
  label: { color: semanticLightTokens.foreground, fontSize: 10, fontWeight: "700", lineHeight: 13 } satisfies TextStyle,
  primaryLabel: { color: semanticLightTokens.accent },
  successLabel: { color: semanticLightTokens.success },
  warningLabel: { color: semanticLightTokens.warning },
  dangerLabel: { color: semanticLightTokens.danger },
});
export const Badge = Chip;
