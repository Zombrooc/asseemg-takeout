import type { ComponentProps } from "react";
import { StyleSheet } from "react-native";
import { Button } from "./button";

const styles = StyleSheet.create({ button: { minHeight: 44, paddingHorizontal: 12 } });

export function IconButton({ style, ...props }: ComponentProps<typeof Button>) {
  return <Button {...props} variant="ghost" style={[styles.button, style]} />;
}
