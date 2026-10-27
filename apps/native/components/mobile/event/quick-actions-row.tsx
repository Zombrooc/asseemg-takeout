import { Button } from "@/components/ui";
import { View } from "@/lib/primitives";
import Ionicons from "@expo/vector-icons/Ionicons";
import { StyleSheet } from "react-native";

type Props = {
  onScan: () => void;
};

export function QuickActionsRow({ onScan }: Props) {
  return (
    <View className="items-center">
      <Button
        testID="events-scan-ticket"
        size="sm"
        variant="danger"
        style={styles.qrButton}
        onPress={onScan}
      >
        <Ionicons name="qr-code-outline" size={21} color="#ffffff" />
      </Button>
    </View>
  );
}

const styles = StyleSheet.create({
  qrButton: { width: 52, height: 44, minHeight: 44, paddingHorizontal: 0, paddingVertical: 0, borderRadius: 12 },
});
