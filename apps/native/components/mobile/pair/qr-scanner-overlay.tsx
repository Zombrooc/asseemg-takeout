import { Button } from "@/components/ui";
import { Text, View } from "@/lib/primitives";
import { useResponsiveScale } from "@/utils/responsive";
import { useSafeAreaInsets } from "react-native-safe-area-context";

export function QrScannerOverlay({ description, onCancel }: { description: string; onCancel: () => void }) {
  const insets = useSafeAreaInsets();
  const { scale } = useResponsiveScale();

  return (
    <View className="absolute right-0 bottom-0 left-0 bg-black/70" style={{ padding: scale(16), paddingBottom: scale(16) + insets.bottom }}>
      <Text className="mb-2 text-center text-sm text-white">{description}</Text>
      <Button variant="bordered" onPress={onCancel}>Cancelar</Button>
    </View>
  );
}
