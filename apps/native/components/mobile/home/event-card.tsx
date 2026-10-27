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
      className="mb-3 active:opacity-80 rounded-[14px]"
    >
      <Card className="p-[19px] border border-[#e7eaee] rounded-[14px] bg-card">
        <View className="flex-row items-start justify-between gap-3">
          <View className="flex-row items-center gap-1.5 flex-1 min-w-0 shrink">
            <Ionicons name="calendar-outline" size={14} color="#c02232" />
            <Text className="text-accent text-[11px] font-extrabold leading-tight">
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
          className="text-foreground font-extrabold text-[17px] leading-[22px] tracking-[-0.55px] mt-[13px]"
          numberOfLines={3}
        >
          {event.name ?? event.eventId}
        </Text>
        <Text className="text-muted-foreground text-xs mt-2 leading-snug" numberOfLines={1}>
          {presentation.contextLabel}
        </Text>

        {presentation.hasStats ? (
          <View className="mt-[14px]">
            <View className="h-[5px] rounded-full bg-muted/20 overflow-hidden w-full">
              <View
                className="h-full rounded-full bg-accent"
                style={{ width: `${presentation.progress}%` }}
              />
            </View>
          </View>
        ) : null}

        <View className="flex-row items-center justify-between gap-3 border-t border-border mt-[18px] pt-[14px]">
          {presentation.hasStats ? (
            <View className="flex-row gap-4 flex-wrap flex-1">
              <Text className="text-muted-foreground text-[11px] leading-snug">
                <Text className="text-foreground font-extrabold">{totalParticipants}</Text>{" "}
                participantes
              </Text>
              <Text className="text-muted-foreground text-[11px] leading-snug">
                <Text className="text-foreground font-extrabold">{confirmed}</Text>{" "}
                entregues
              </Text>
            </View>
          ) : (
            <View className="flex-1" />
          )}
          <View className="flex-row items-center gap-1 shrink-0">
            <Text className="text-accent text-[11px] font-extrabold">Abrir</Text>
            <Ionicons name="chevron-forward" size={15} color="#c02232" />
          </View>
        </View>
      </Card>
    </Pressable>
  );
}
