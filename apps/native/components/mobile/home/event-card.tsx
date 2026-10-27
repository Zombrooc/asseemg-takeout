import Ionicons from "@expo/vector-icons/Ionicons";

import type { EventSummary } from "@/lib/takeout-api-types";
import { getEventCardPresentation } from "@/lib/event-card-presentation";
import { Card, Chip } from "@/components/ui";
import { Pressable, Text, View } from "@/lib/primitives";

type Props = {
  event: EventSummary;
  onPress: (eventId: string) => void;
  isLive?: boolean;
  totalParticipants?: number;
  confirmed?: number;
};

export function EventCard({
  event,
  onPress,
  isLive = true,
  totalParticipants,
  confirmed,
}: Props) {
  const presentation = getEventCardPresentation(event, isLive, {
    totalParticipants,
    confirmed,
  });

  return (
    <Pressable
      testID={`event-card-${event.eventId}`}
      onPress={() => onPress(event.eventId)}
      accessibilityRole="button"
      accessibilityLabel={`Abrir atendimento de ${event.name ?? event.eventId}`}
      accessibilityHint="Abre a lista de participantes do evento"
      className="mb-3 rounded-[14px] active:opacity-80"
    >
      <Card className="rounded-[14px] border border-[#e7eaee] bg-card p-[19px]">
        <View className="flex-row items-start justify-between gap-3">
          <View className="min-w-0 flex-1 shrink flex-row items-center gap-1.5">
            <Ionicons name="calendar-outline" size={14} color="#c02232" />
            <Text className="font-extrabold text-[11px] text-accent leading-tight">
              {presentation.dateLabel}
            </Text>
          </View>
          <View className="shrink-0">
            <Chip color={isLive ? "default" : "danger"} size="sm">
              <Chip.Label>{presentation.availabilityLabel}</Chip.Label>
            </Chip>
          </View>
        </View>

        <Text
          className="mt-[13px] font-extrabold text-[17px] text-foreground leading-[22px] tracking-[-0.55px]"
          numberOfLines={3}
        >
          {event.name ?? event.eventId}
        </Text>
        <Text className="mt-2 text-muted-foreground text-xs leading-snug" numberOfLines={1}>
          {presentation.contextLabel}
        </Text>

        {presentation.hasStats ? (
          <View className="mt-[14px]">
            <View className="h-[5px] w-full overflow-hidden rounded-full bg-muted/20">
              <View
                className="h-full rounded-full bg-accent"
                style={{ width: `${presentation.progress}%` }}
              />
            </View>
          </View>
        ) : null}

        <View className="mt-[18px] flex-row items-center justify-between gap-3 border-border border-t pt-[14px]">
          {presentation.hasStats ? (
            <View className="flex-1 flex-row flex-wrap gap-4">
              <Text className="text-[11px] text-muted-foreground leading-snug">
                <Text className="font-extrabold text-foreground">{totalParticipants}</Text>{" "}
                participantes
              </Text>
              <Text className="text-[11px] text-muted-foreground leading-snug">
                <Text className="font-extrabold text-foreground">{confirmed}</Text>{" "}
                entregues
              </Text>
            </View>
          ) : (
            <View className="flex-1" />
          )}
          <View className="shrink-0 flex-row items-center gap-1">
            <Text className="font-extrabold text-[11px] text-accent">Abrir</Text>
            <Ionicons name="chevron-forward" size={15} color="#c02232" />
          </View>
        </View>
      </Card>
    </Pressable>
  );
}
