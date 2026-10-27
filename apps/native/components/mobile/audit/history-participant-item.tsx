import Ionicons from "@expo/vector-icons/Ionicons";
import { memo } from "react";
import { StyleSheet } from "react-native";

import { ActivityIndicator, Text, View } from "@/lib/primitives";
import { useParticipantEntity } from "@/lib/participant-store";
import { isLegacyParticipant } from "@/lib/takeout-identity";
import { getHistoryParticipantStatus } from "@/lib/history-participant-status";
import { recordTakeoutMetric } from "@/lib/takeout-metrics";
import { semanticLightTokens as token } from "@/theme/tokens";

type Props = {
  entityKey: string;
  deviceId: string | null;
};

export const HistoryParticipantItem = memo(function HistoryParticipantItem({ entityKey, deviceId }: Props) {
  const snapshot = useParticipantEntity(entityKey);
  if (!snapshot) {
    recordTakeoutMetric("participant_missing_snapshot");
    return (
      <View
        accessible
        accessibilityLabel="Carregando participante"
        style={[styles.row, styles.placeholderRow]}
        testID="history-participant-placeholder"
      >
        <ActivityIndicator color={token.textTertiary} size="small" />
        <Text style={styles.placeholderText}>Carregando participante…</Text>
      </View>
    );
  }

  const participant = snapshot.participant;
  const legacyParticipant = snapshot.sourceType === "legacy_csv" && isLegacyParticipant(participant)
    ? participant
    : null;
  const eventParticipant = participant as { bibNumber?: number | null; ticketName?: string | null };
  const bibNumber = legacyParticipant?.bibNumber ?? eventParticipant.bibNumber ?? null;
  const ticketLabel = legacyParticipant?.modality ?? eventParticipant.ticketName ?? "Ingresso";
  const status = getHistoryParticipantStatus(snapshot, deviceId);

  return (
    <View style={styles.row} testID={`history-participant-${participant.id}`}>
      <View style={styles.iconColumn}>
        <Ionicons name={status.icon} size={19} color={status.color} />
      </View>
      <View style={styles.copy}>
        <Text style={styles.name} numberOfLines={1} selectable>
          {participant.name ?? "Participante sem nome"}
        </Text>
        <Text style={styles.ticket} numberOfLines={1} selectable>
          {bibNumber == null ? ticketLabel : `Peito #${bibNumber} · ${ticketLabel}`}
        </Text>
        <Text style={styles.detail} numberOfLines={1}>
          {status.detail}
        </Text>
      </View>
      <View style={[styles.status, { backgroundColor: status.backgroundColor, borderColor: status.borderColor }]}>
        <Text style={[styles.statusText, { color: status.color }]} numberOfLines={1}>
          {status.label}
        </Text>
      </View>
    </View>
  );
});

const styles = StyleSheet.create({
  row: {
    minHeight: 87,
    paddingHorizontal: 16,
    paddingVertical: 14,
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 11,
    backgroundColor: token.surface,
    borderBottomWidth: 1,
    borderBottomColor: token.borderSubtle,
  },
  placeholderRow: {
    alignItems: "center",
    justifyContent: "center",
  },
  placeholderText: {
    color: token.textTertiary,
    fontSize: 12,
    fontWeight: "600",
  },
  iconColumn: {
    width: 20,
    paddingTop: 1,
    alignItems: "center",
  },
  copy: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  name: {
    color: token.textPrimary,
    fontSize: 14,
    lineHeight: 18,
    fontWeight: "800",
  },
  ticket: {
    color: token.textTertiary,
    fontSize: 11,
    lineHeight: 15,
  },
  detail: {
    color: token.textTertiary,
    fontSize: 11,
    lineHeight: 15,
  },
  status: {
    maxWidth: 118,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderWidth: 1,
    borderRadius: 999,
    alignSelf: "flex-start",
  },
  statusText: {
    fontSize: 10,
    lineHeight: 13,
    fontWeight: "800",
    textAlign: "center",
  },
});
