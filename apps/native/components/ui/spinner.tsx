import { ActivityIndicator } from "@/lib/primitives";
import { semanticLightTokens } from "@/theme/tokens";
export function Spinner({ size = "small", color = semanticLightTokens.accent }: { size?: "small" | "large"; color?: string }) { return <ActivityIndicator size={size} color={color} />; }
