import type { PropsWithChildren, ReactElement } from "react";
import { FlatList as NativeFlatList, KeyboardAvoidingView, Platform, type FlatListProps, type ScrollViewProps, type ViewProps } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { ScrollView, View } from "@/lib/primitives";
type BaseProps = { className?: string; contentClassName?: string; keyboardAware?: boolean };
type ScrollModeProps = { mode?: "scroll"; scrollViewProps?: ScrollViewProps };
type FlatListModeProps<T> = { mode: "flatlist"; flatListProps: FlatListProps<T> };
type StaticModeProps = { mode: "static" };
type ScreenProps<T> = PropsWithChildren<BaseProps & (ScrollModeProps | FlatListModeProps<T> | StaticModeProps) & ViewProps>;
export function Screen<T>(props: ScreenProps<T>): ReactElement { const { children, className, contentClassName, keyboardAware = true, ...rest } = props; const insets = useSafeAreaInsets(); const mode = props.mode ?? "scroll"; const body = mode === "flatlist" ? <NativeFlatList<T> keyboardShouldPersistTaps="handled" {...(props as FlatListModeProps<T>).flatListProps} contentContainerStyle={[{ flexGrow: 1 }, (props as FlatListModeProps<T>).flatListProps.contentContainerStyle]} /> : mode === "static" ? <View className={`flex-1 ${contentClassName ?? ""}`}>{children}</View> : <ScrollView keyboardShouldPersistTaps="handled" contentInsetAdjustmentBehavior="automatic" {...(props as ScrollModeProps).scrollViewProps} contentContainerStyle={[{ flexGrow: 1 }, (props as ScrollModeProps).scrollViewProps?.contentContainerStyle]}><View className={contentClassName}>{children}</View></ScrollView>; const root = <View {...rest} className={`flex-1 bg-background ${className ?? ""}`} style={[{ paddingTop: insets.top, paddingBottom: insets.bottom, paddingLeft: insets.left, paddingRight: insets.right }, rest.style]}>{body}</View>; if (!keyboardAware) return root; return <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined}>{root}</KeyboardAvoidingView>; }
export function Container<T>(props: ScreenProps<T>) { return <Screen {...props} />; }
export const ScreenContainer = Screen;
