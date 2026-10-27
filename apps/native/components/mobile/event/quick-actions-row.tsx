import { Button } from "@/components/ui";
import { View } from "@/lib/primitives";
import Ionicons from "@expo/vector-icons/Ionicons";

type Props = {
  onScan: () => void;
  onCreateReservation?: () => void;
  createDisabled?: boolean;
};

export function QuickActionsRow({
  onScan,
  onCreateReservation,
  createDisabled = false,
}: Props) {
  return (
    <View className="flex-row gap-2 flex-wrap items-center mt-2">
      <Button
        testID="events-scan-ticket"
        size="sm"
        variant="bordered"
        className="px-4 py-2 rounded-xl min-h-[40px] border-border"
        onPress={onScan}
      >
        <Ionicons name="qr-code-outline" size={20} color="#ffffff" />
      </Button>
      {onCreateReservation ? (
        <Button
          variant="bordered"
          size="sm"
          className="px-4 py-2 rounded-xl min-h-[40px] border-border"
          onPress={onCreateReservation}
          isDisabled={createDisabled}
        >
          Cadastrar reserva
        </Button>
      ) : null}
    </View>
  );
}
