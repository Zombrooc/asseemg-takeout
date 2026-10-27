import type { EventSummary } from "@/lib/takeout-api-types";
import { formatEventCardDate } from "@/lib/format-date";

type EventCardStats = {
  totalParticipants?: number;
  confirmed?: number;
};

export function getEventCardPresentation(
  event: EventSummary,
  isLive: boolean,
  { totalParticipants, confirmed }: EventCardStats = {},
) {
  const hasStats =
    totalParticipants != null &&
    confirmed != null &&
    totalParticipants >= 0 &&
    confirmed >= 0;
  const progress =
    hasStats && totalParticipants > 0
      ? Math.min(100, Math.round((confirmed / totalParticipants) * 100))
      : 0;

  return {
    availabilityLabel: isLive ? "Ao vivo" : "OFFLINE",
    contextLabel:
      event.sourceType === "legacy_csv"
        ? "Evento importado"
        : "Atendimento de kits",
    dateLabel: formatEventCardDate(event.startDate) ?? "Data não informada",
    hasStats,
    progress,
  };
}
