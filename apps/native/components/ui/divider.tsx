import { View } from "@/lib/primitives";
import type { ViewProps } from "react-native";
export function Divider({ className, style, ...props }: ViewProps & { className?: string }) { return <View {...props} className={`h-px bg-border ${className ?? ""}`} style={style} />; }
