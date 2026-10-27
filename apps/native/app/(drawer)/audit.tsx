import { buildLegacyParticipantAlertMap } from "@pickup/api/legacy-participant-alerts";
import { useTakeoutConnection } from "@/contexts/takeout-connection-context";
import { HistoryParticipantItem } from "@/components/mobile/audit";
import type {
  LegacyEventParticipant,
  ParticipantAlert,
} from "@/lib/takeout-api-types";
import { useQuery } from "@tanstack/react-query";
import { Link, useLocalSearchParams } from "expo-router";
import { useEffect, useMemo, useState } from "react";
import { FlashList } from "@shopify/flash-list";
import { StyleSheet, Text, View } from "react-native";

import { AppShell, Button, ScreenContainer, Spinner } from "@/components/ui";
import { useTakeoutRealtime } from "@/lib/takeout-realtime";
import {
  participantStore,
  useParticipantCounts,
  useParticipantIds,
} from "@/lib/participant-store";
import {
  isLegacyParticipant,
  type TakeoutParticipant,
  type TakeoutSourceType,
} from "@/lib/takeout-identity";
import {
  loadParticipantSnapshot,
  loadParticipantSourceType,
  persistParticipantSnapshot,
} from "@/lib/storage/participant-repository";
import { getSyncCursor } from "@/lib/storage/takeout-database";
import { normalizeDateOnly } from "@/lib/format-date";

const PARTICIPANTS_REFRESH_INTERVAL_MS = 120_000;
const EMPTY_PARTICIPANT_ALERT_MAP: Record<string, ParticipantAlert[]> = {};

function normalizeParticipantBirthDate(participant: TakeoutParticipant): TakeoutParticipant {
  const normalized = normalizeDateOnly(participant.birthDate);
  if (isLegacyParticipant(participant)) {
    return normalized === participant.birthDate
      ? participant
      : { ...participant, birthDate: normalized ?? "" };
  }
  return normalized === participant.birthDate
    ? participant
    : { ...participant, birthDate: normalized };
}

export default function AuditScreen() {
  const { eventId: requestedEventId } = useLocalSearchParams<{ eventId?: string }>();
  const { api, isPaired, isReachable, baseUrl, deviceId, accessToken } = useTakeoutConnection();
  const [persistedSourceType, setPersistedSourceType] = useState<TakeoutSourceType | null>(null);

  const eventsQuery = useQuery({
    queryKey: ["takeout-events"],
    queryFn: () => (api ? api.getEvents() : Promise.reject(new Error("No API"))),
    enabled: !!api && isPaired && isReachable,
  });

  const event = eventsQuery.data?.find((item) => item.eventId === requestedEventId) ?? eventsQuery.data?.[0] ?? null;
  const eventId = event?.eventId ?? null;

  useTakeoutRealtime(eventId ?? undefined, baseUrl, deviceId, accessToken);

  useEffect(() => {
    if (!eventId) return;
    let cancelled = false;
    void loadParticipantSourceType(eventId).then((value) => {
      if (!cancelled) setPersistedSourceType(value);
    });
    return () => {
      cancelled = true;
    };
  }, [eventId]);

  const sourceType: TakeoutSourceType = event
    ? event.sourceType === "legacy_csv" ? "legacy_csv" : "json_sync"
    : persistedSourceType ?? "json_sync";

  const participantsQuery = useQuery<TakeoutParticipant[]>({
    queryKey: ["takeout-event-participants", eventId],
    queryFn: async () => {
      if (!eventId) throw new Error("No event");
      if (!api || !isReachable) {
        return sourceType === "legacy_csv"
          ? loadParticipantSnapshot(eventId, "legacy_csv")
          : loadParticipantSnapshot(eventId, "json_sync");
      }

      const snapshotCursor = await getSyncCursor(eventId);
      const participants = sourceType === "legacy_csv"
        ? await api.getLegacyEventParticipants(eventId)
        : await api.getEventParticipants(eventId);
      const normalized = participants.map(normalizeParticipantBirthDate);
      await persistParticipantSnapshot(eventId, sourceType, normalized, snapshotCursor?.lastSeq ?? 0);
      return sourceType === "legacy_csv"
        ? loadParticipantSnapshot(eventId, "legacy_csv")
        : loadParticipantSnapshot(eventId, "json_sync");
    },
    enabled: !!eventId,
    refetchInterval: isReachable ? PARTICIPANTS_REFRESH_INTERVAL_MS : false,
    refetchIntervalInBackground: true,
  });

  const participants = participantsQuery.data ?? [];
  const participantAlertMap = useMemo<Record<string, ParticipantAlert[]>>(
    () => sourceType === "legacy_csv"
      ? buildLegacyParticipantAlertMap(participants as LegacyEventParticipant[])
      : EMPTY_PARTICIPANT_ALERT_MAP,
    [participants, sourceType],
  );

  useEffect(() => {
    if (!eventId) return;
    participantStore.hydrate(eventId, sourceType, participants, participantAlertMap);
  }, [eventId, participants, participantAlertMap, sourceType]);

  const participantIds = useParticipantIds(eventId ?? "", sourceType);
  const counts = useParticipantCounts(eventId ?? "", sourceType);

  const auditQuery = useQuery({
    queryKey: ["takeout-audit", eventId],
    queryFn: () => api && eventId
      ? api.getAudit({ eventId })
      : Promise.reject(new Error("No API")),
    enabled: !!api && !!eventId && isReachable,
  });

  useEffect(() => {
    if (!eventId || sourceType === "legacy_csv" || !auditQuery.data?.length) return;
    const latestByTicket = new Map<string, string>();
    for (const item of auditQuery.data) {
      if (!latestByTicket.has(item.ticket_id)) latestByTicket.set(item.ticket_id, item.status);
    }
    latestByTicket.forEach((status, ticketId) => {
      if (status === "CONFIRMED" || status === "DUPLICATE") {
        participantStore.setAuthoritativeCheckin(eventId, sourceType, ticketId, true);
      } else if (status === "REVERSED") {
        participantStore.setAuthoritativeCheckin(eventId, sourceType, ticketId, false);
      }
    });
  }, [auditQuery.data, eventId, sourceType]);

  if (!isPaired) {
    return (
      <ScreenContainer mode="static">
        <View style={styles.unpairedContent}>
          <Text style={styles.unpairedTitle}>Histórico</Text>
          <Text style={styles.unpairedCopy}>
            Pareie com o desktop para acompanhar as retiradas do evento.
          </Text>
          <Link href="/pair" asChild>
            <Button testID="audit-pair-cta">Parear com o Desktop</Button>
          </Link>
        </View>
      </ScreenContainer>
    );
  }

  return (
    <AppShell active="audit">
      <View style={styles.screen}>
        <View style={styles.headerContent}>
          <Text style={styles.kicker}>CONFERÊNCIA</Text>
          <Text style={styles.title}>Histórico</Text>
          <Text style={styles.subtitle}>
            Acompanhe os estados das retiradas do evento selecionado.
          </Text>
        </View>
        <View style={styles.eventCard}>
          {event ? (
            <View style={styles.eventCardHeader}>
              <Text style={styles.eventName} numberOfLines={2}>{event.name ?? event.eventId}</Text>
              <Text style={styles.eventMeta}>
                {counts.total} {counts.total === 1 ? "participante" : "participantes"}
                {counts.confirmed > 0 ? ` · ${counts.confirmed} entregues` : ""}
              </Text>
            </View>
          ) : null}
          <FlashList
            data={participantIds}
            keyExtractor={(entityKey) => entityKey}
            renderItem={({ item }) => <HistoryParticipantItem entityKey={item} deviceId={deviceId} />}
            ListEmptyComponent={
              participantsQuery.isLoading || eventsQuery.isLoading ? (
                <View style={styles.emptyState}>
                  <Spinner size="large" />
                  <Text style={styles.emptyCopy}>Carregando participantes...</Text>
                </View>
              ) : (
                <View style={styles.emptyState}>
                  <Text style={styles.emptyTitle}>
                    {event ? "Nenhum participante" : "Nenhum evento disponível"}
                  </Text>
                  <Text style={styles.emptyCopy}>
                    {event
                      ? "Os participantes aparecerão aqui quando estiverem disponíveis."
                      : "Importe ou selecione um evento no desktop para ver o histórico."}
                  </Text>
                </View>
              )
            }
            contentContainerStyle={styles.listContent}
            style={styles.list}
          />
        </View>
      </View>
    </AppShell>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: "#ffffff",
  },
  list: {
    flex: 1,
  },
  listContent: {
    paddingBottom: 20,
  },
  headerContent: {
    paddingHorizontal: 18,
    paddingTop: 26,
    paddingBottom: 16,
  },
  kicker: {
    color: "#c93647",
    fontSize: 11,
    lineHeight: 14,
    fontWeight: "800",
    letterSpacing: 0.7,
  },
  title: {
    marginTop: 7,
    color: "#151a20",
    fontSize: 26,
    lineHeight: 31,
    fontWeight: "800",
    letterSpacing: -1.4,
  },
  subtitle: {
    marginTop: 8,
    color: "#64707e",
    fontSize: 13,
    lineHeight: 20,
  },
  eventCard: {
    flex: 1,
    minHeight: 0,
    marginHorizontal: 18,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: "#e0e5ea",
    borderRadius: 13,
    backgroundColor: "#ffffff",
  },
  eventCardHeader: {
    paddingHorizontal: 17,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: "#e7eaee",
  },
  eventName: {
    color: "#151a20",
    fontSize: 14,
    lineHeight: 19,
    fontWeight: "800",
  },
  eventMeta: {
    marginTop: 5,
    color: "#64707e",
    fontSize: 12,
    lineHeight: 16,
  },
  emptyState: {
    minHeight: 180,
    paddingHorizontal: 24,
    alignItems: "center",
    justifyContent: "center",
    gap: 9,
  },
  emptyTitle: {
    color: "#151a20",
    fontSize: 15,
    fontWeight: "800",
    textAlign: "center",
  },
  emptyCopy: {
    color: "#64707e",
    fontSize: 12,
    lineHeight: 18,
    textAlign: "center",
  },
  unpairedContent: {
    flex: 1,
    padding: 16,
    paddingTop: 24,
  },
  unpairedTitle: {
    marginBottom: 8,
    color: "#151a20",
    fontSize: 24,
    fontWeight: "800",
  },
  unpairedCopy: {
    marginBottom: 24,
    color: "#64707e",
    lineHeight: 20,
  },
});
