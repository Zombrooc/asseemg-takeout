import type { PropsWithChildren } from "react";
import { StyleSheet, type TextProps, type TextStyle, type ViewProps, type ViewStyle } from "react-native";
import { Text as NativeText, View } from "@/lib/primitives";
import { semanticLightTokens } from "@/theme/tokens";

export type StackStyleProps = {
  flex?: number;
  flexShrink?: number;
  flexDirection?: ViewStyle["flexDirection"];
  gap?: number | string;
  padding?: number | string;
  paddingHorizontal?: number | string;
  paddingVertical?: number | string;
  paddingTop?: number | string;
  paddingBottom?: number | string;
  marginTop?: number | string;
  marginBottom?: number | string;
  minWidth?: number | string;
  borderWidth?: number;
  borderBottomWidth?: number;
  borderTopWidth?: number;
  borderColor?: string;
  backgroundColor?: string;
  overflow?: ViewStyle["overflow"];
  alignItems?: ViewStyle["alignItems"];
  justifyContent?: ViewStyle["justifyContent"];
  flexWrap?: ViewStyle["flexWrap"];
  position?: ViewStyle["position"];
  top?: number;
  right?: number;
  bottom?: number;
  left?: number;
};

export type StackProps = PropsWithChildren<ViewProps & StackStyleProps>;

const baseStyles = StyleSheet.create({ row: { flexDirection: "row" }, column: { flexDirection: "column" } });

function value(value: number | string | undefined): number | string | undefined {
  if (typeof value === "number") return value;
  if (!value) return value;
  const match = /^\$(\d+)$/.exec(value);
  return match ? Number(match[1]) * 4 : value;
}

export function resolveToken(token: string | undefined): string | undefined {
  if (!token || !token.startsWith("$")) return token;
  const tokens: Record<string, string> = {
    $background: semanticLightTokens.background,
    $foreground: semanticLightTokens.foreground,
    $card: semanticLightTokens.card,
    $border: semanticLightTokens.border,
    $accent: semanticLightTokens.accent,
    $success: semanticLightTokens.success,
    $warning: semanticLightTokens.warning,
    $danger: semanticLightTokens.danger,
    $textSecondary: semanticLightTokens.textSecondary,
  };
  return tokens[token] ?? token;
}

export function stackStyle(props: StackStyleProps): ViewStyle {
  const { flex, flexShrink, flexDirection, gap, padding, paddingHorizontal, paddingVertical, paddingTop, paddingBottom, marginTop, marginBottom, minWidth, borderWidth, borderBottomWidth, borderTopWidth, borderColor, backgroundColor, overflow, alignItems, justifyContent, flexWrap, position, top, right, bottom, left } = props;
  return { flex, flexShrink, flexDirection, gap: value(gap) as number | undefined, padding: value(padding) as ViewStyle["padding"], paddingHorizontal: value(paddingHorizontal) as ViewStyle["paddingHorizontal"], paddingVertical: value(paddingVertical) as ViewStyle["paddingVertical"], paddingTop: value(paddingTop) as ViewStyle["paddingTop"], paddingBottom: value(paddingBottom) as ViewStyle["paddingBottom"], marginTop: value(marginTop) as ViewStyle["marginTop"], marginBottom: value(marginBottom) as ViewStyle["marginBottom"], minWidth: value(minWidth) as ViewStyle["minWidth"], borderWidth, borderBottomWidth, borderTopWidth, borderColor: resolveToken(borderColor), backgroundColor: resolveToken(backgroundColor), overflow, alignItems, justifyContent, flexWrap, position, top, right, bottom, left };
}

function splitStackProps(props: StackProps) {
  const { flex, flexShrink, flexDirection, gap, padding, paddingHorizontal, paddingVertical, paddingTop, paddingBottom, marginTop, marginBottom, minWidth, borderWidth, borderBottomWidth, borderTopWidth, borderColor, backgroundColor, overflow, alignItems, justifyContent, flexWrap, position, top, right, bottom, left, ...nativeProps } = props;
  return { nativeProps, styleProps: { flex, flexShrink, flexDirection, gap, padding, paddingHorizontal, paddingVertical, paddingTop, paddingBottom, marginTop, marginBottom, minWidth, borderWidth, borderBottomWidth, borderTopWidth, borderColor, backgroundColor, overflow, alignItems, justifyContent, flexWrap, position, top, right, bottom, left } };
}
export function YStack({ children, style, ...props }: StackProps) {
  const { nativeProps, styleProps } = splitStackProps(props);
  return <View {...nativeProps} style={[baseStyles.column, stackStyle({ ...styleProps, flexDirection: styleProps.flexDirection ?? "column" }), style]}>{children}</View>;
}

export function XStack({ children, style, ...props }: StackProps) {
  const { nativeProps, styleProps } = splitStackProps(props);
  return <View {...nativeProps} style={[baseStyles.row, stackStyle({ ...styleProps, flexDirection: styleProps.flexDirection ?? "row" }), style]}>{children}</View>;
}

type TheventTextProps = TextProps & { color?: string; fontSize?: number; fontWeight?: TextStyle["fontWeight"]; lineHeight?: number; flex?: number; textAlign?: TextStyle["textAlign"]; marginBottom?: number | string };
export function Text({ color, fontSize, fontWeight, lineHeight, flex, textAlign, marginBottom, style, ...props }: TheventTextProps) { return <NativeText {...props} style={[{ color: resolveToken(color), fontSize, fontWeight, lineHeight, flex, textAlign, marginBottom: (typeof marginBottom === "string" ? value(marginBottom) : marginBottom) as TextStyle["marginBottom"] }, style]} />; }
