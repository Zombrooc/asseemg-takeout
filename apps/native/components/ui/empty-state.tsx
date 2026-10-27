import type { ReactNode } from "react";
import { Button } from "./button";
import { Text, View } from "@/lib/primitives";
type Props = { icon?: ReactNode; title: string; description?: string; cta?: { label: string; onPress: () => void }; action?: ReactNode };
export function EmptyState({ icon, title, description, cta, action }: Props) { return <View className="min-h-[200px] flex-1 items-center justify-center px-4 py-10">{icon ? <View className="mb-4 h-12 w-12 items-center justify-center rounded-full bg-muted/20">{icon}</View> : null}<Text className="text-center text-base font-semibold leading-tight text-foreground">{title}</Text>{description ? <Text className="mt-2 max-w-[280px] text-center text-sm leading-relaxed text-muted-foreground">{description}</Text> : null}{cta ? <View className="mt-6"><Button onPress={cta.onPress}>{cta.label}</Button></View> : action ? <View className="mt-6">{action}</View> : null}</View>; }
