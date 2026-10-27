import Ionicons from "@expo/vector-icons/Ionicons";
import { useRouter } from "expo-router";

import { Card } from "@/components/ui";
import { getConnectionStatusPresentation } from "@/lib/connection-status-presentation";
import { Pressable, Text, View } from "@/lib/primitives";

type Props = {
  isReachable: boolean;
  isConnecting?: boolean;
  onRetry: () => void;
};

const toneClasses = {
  connected: {
    background: "bg-[#f6faf8] border-[#e3efe8]",
    icon: "#13845c",
  },
  connecting: {
    background: "bg-[#f6faf8] border-[#e3efe8]",
    icon: "#c87800",
  },
  offline: {
    background: "bg-[#fff8ed] border-[#f0e1c7]",
    icon: "#c87800",
  },
} as const;

export function ConnectionStatusCard({
  isReachable,
  isConnecting = false,
  onRetry,
}: Props) {
  const router = useRouter();
  const presentation = getConnectionStatusPresentation(isReachable, isConnecting);
  const tone = toneClasses[presentation.tone];
  const retry = presentation.action === "retry";

  function handleAction() {
    if (retry) {
      onRetry();
      return;
    }
    router.push("/(drawer)/settings");
  }

  return (
    <Card
      flexDirection="row"
      alignItems="center"
      gap={11}
      marginTop={25}
      marginBottom={16}
      className={`rounded-[11px] border p-[13px] ${tone.background}`}
    >
      <Ionicons name={presentation.icon} size={21} color={tone.icon} />
      <View className="min-w-0 flex-1">
        <Text className="font-bold text-foreground text-xs leading-tight">
          {presentation.title}
        </Text>
        <Text className="mt-1 text-[11px] text-muted-foreground leading-[15px]">
          {presentation.subtitle}
        </Text>
      </View>
      <Pressable
        testID="connection-status-action"
        accessibilityRole="button"
        accessibilityLabel={
          retry ? "Tentar reconectar ao desktop" : "Abrir ajustes de conexão"
        }
        onPress={handleAction}
        className="min-h-[40px] min-w-[40px] items-center justify-center active:opacity-70"
      >
        <Ionicons name="chevron-forward" size={18} color="#c02232" />
      </Pressable>
    </Card>
  );
}
