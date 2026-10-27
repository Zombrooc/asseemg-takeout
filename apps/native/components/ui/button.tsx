import { Children, type ReactNode } from "react";
import { ActivityIndicator, Text } from "@/lib/primitives";
import type { PressableProps, StyleProp, ViewStyle } from "react-native";
import { Pressable, StyleSheet } from "react-native";
import { semanticLightTokens } from "@/theme/tokens";

export type ButtonVariant = "primary" | "secondary" | "bordered" | "outline" | "ghost" | "light" | "danger";
type Props = Omit<PressableProps, "children" | "style"> & {
  children?: ReactNode;
  variant?: ButtonVariant;
  loading?: boolean;
  isLoading?: boolean;
  isDisabled?: boolean;
  size?: "sm" | "md" | "lg";
  style?: StyleProp<ViewStyle>;
  flex?: number;
  width?: number | `${number}%`;
};

const styles = StyleSheet.create({
  base: { minHeight: 47, paddingHorizontal: 15, paddingVertical: 11, borderRadius: 10, alignItems: "center", justifyContent: "center", flexDirection: "row", gap: 8 },
  small: { minHeight: 36, paddingHorizontal: 10, paddingVertical: 7, borderRadius: 8 },
  large: { minHeight: 53, paddingHorizontal: 17, paddingVertical: 13 },
  primary: { backgroundColor: semanticLightTokens.accent, borderWidth: 1, borderColor: semanticLightTokens.accent },
  secondary: { backgroundColor: semanticLightTokens.card, borderWidth: 1, borderColor: semanticLightTokens.border },
  outline: { backgroundColor: "transparent", borderWidth: 1, borderColor: semanticLightTokens.accent },
  bordered: { backgroundColor: "transparent", borderWidth: 1, borderColor: semanticLightTokens.border },
  ghost: { backgroundColor: "transparent" },
  danger: { backgroundColor: semanticLightTokens.danger },
  textPrimary: { color: semanticLightTokens.accentForeground },
  textSecondary: { color: semanticLightTokens.foreground },
  textOutline: { color: semanticLightTokens.accent },
  textBordered: { color: semanticLightTokens.foreground },
  textGhost: { color: semanticLightTokens.textSecondary },
  textDanger: { color: semanticLightTokens.dangerForeground },
  text: { fontSize: 13, fontWeight: "700", textAlign: "center" },
  textSmall: { fontSize: 11 },
  textLarge: { fontSize: 14 },
});

export function Button({ children, variant = "primary", loading, isLoading, isDisabled, disabled, style, flex, width, size = "md", ...props }: Props) {
  const busy = loading ?? isLoading ?? false;
  const disabledState = disabled ?? isDisabled ?? false;
  const outlined = variant === "outline" || variant === "bordered";
  const quiet = variant === "ghost" || variant === "light";
  const sizeStyle = size === "sm" ? styles.small : size === "lg" ? styles.large : null;
  const sizeTextStyle = size === "sm" ? styles.textSmall : size === "lg" ? styles.textLarge : null;
  const variantStyle = variant === "primary" ? styles.primary : variant === "danger" ? styles.danger : variant === "bordered" ? styles.bordered : outlined ? styles.outline : quiet ? styles.ghost : styles.secondary;
  const textStyle = variant === "primary" ? styles.textPrimary : variant === "danger" ? styles.textDanger : variant === "bordered" ? styles.textBordered : outlined ? styles.textOutline : quiet ? styles.textGhost : styles.textSecondary;
  return (
    <Pressable
      {...props}
      disabled={disabledState || busy}
      accessibilityState={{ disabled: disabledState || busy }}
      style={({ pressed }: { pressed: boolean }) => [styles.base, sizeStyle, variantStyle, { opacity: disabledState || busy ? 0.48 : pressed ? 0.82 : 1 }, flex == null && width == null ? null : { flex, width }, style]}
    >
      {busy ? (
        <ActivityIndicator size="small" color={textStyle.color as string} />
      ) : (
        Children.map(children, (child) =>
          typeof child === "string" || typeof child === "number" ? (
            <Text style={[styles.text, sizeTextStyle, textStyle]}>{child}</Text>
          ) : (
            child
          ),
        )
      )}
    </Pressable>
  );
}
