import type { AuditEvent } from "@/lib/takeout-api-types";
import { formatDateBR } from "@/lib/format-date";
import { getAuditItemTitle } from "@/lib/audit-item-title";

import { Card } from "@/components/ui";
import { Text, View } from "@/lib/primitives";

function statusLabel(status: AuditEvent["status"]): string {
  switch (status) {
    case "CONFIRMED":
      return "Confirmado";
    case "DUPLICATE":
      return "Duplicado";
    case "FAILED":
      return "Falho";
    case "REVERSED":
      return "Desfeito";
  }
}

export function AuditListItem({ item }: { item: AuditEvent }) {
  const title = getAuditItemTitle(item);
  return (
    <Card>
      <View className="flex-row items-center justify-between gap-2">
        <Text className="min-w-0 flex-1 font-medium text-foreground" numberOfLines={1} ellipsizeMode="tail">{title}</Text>
        <Text className="text-muted-foreground text-xs">{statusLabel(item.status)}</Text>
      </View>
      <Text className="mt-1 text-muted-foreground text-xs">
        {item.created_at ? formatDateBR(item.created_at) : "—"}
      </Text>
    </Card>
  );
}
