import { Banner, Button } from "@/components/ui";
import { Text } from "@/lib/primitives";

export function OfflineQueueNotice({
  visible,
  count = 0,
  onPress,
}: {
  visible: boolean;
  count?: number;
  onPress?: () => void;
}) {
  if (!visible) return null;

  return (
    <Banner className="mx-4 mt-2 px-3 py-2 rounded-xl border border-warning/30 bg-warning/10">
      <Text className="text-foreground text-xs leading-relaxed font-semibold">
        {count} registro(s) aguardando sincronização
      </Text>
      <Text className="text-muted-foreground text-xs leading-relaxed mt-1">
        Salvar localmente não significa confirmação no desktop.
      </Text>
      {onPress ? (
        <Button variant="ghost" size="sm" className="self-end mt-1 px-1" onPress={onPress}>
          Ver fila
        </Button>
      ) : null}
    </Banner>
  );
}
