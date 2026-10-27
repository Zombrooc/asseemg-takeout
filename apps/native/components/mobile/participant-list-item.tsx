import Ionicons from "@expo/vector-icons/Ionicons";
import { memo } from "react";
import { StyleSheet, Text, View } from "react-native";

import { Button } from "@/components/ui/button";
import { ActivityIndicator } from "@/lib/primitives";
import { getParticipantListState } from "@/lib/participant-list-state";
import type { ParticipantAlert } from "@/lib/takeout-api-types";
import type { ParticipantSyncStatus } from "@/lib/participant-store";
import { semanticLightTokens as token } from "@/theme/tokens";

export type ParticipantListItemProps = {
  entityKey: string;
  id: string;
  ticketId: string;
  name: string | null;
  ticketLabel: string;
  bibNumber?: number | null;
  shirtSize?: string | null;
  isConfirmed: boolean;
  isPendingSync: boolean;
  isConflict: boolean;
  syncStatus?: ParticipantSyncStatus;
  lockedByOther: boolean;
  alerts?: ParticipantAlert[];
  onPrimaryAction: (entityKey: string) => void;
  onEdit: (entityKey: string) => void;
  onDismissConflict: (ticketId: string) => void;
};

export function ParticipantListItemPlaceholder() {
  return (
    <View
      accessible
      accessibilityLabel="Carregando participante"
      style={[styles.card, styles.placeholderCard]}
      testID="participant-list-item-placeholder"
    >
      <ActivityIndicator color={token.textTertiary} size="small" />
      <Text style={styles.placeholderText}>Carregando participante…</Text>
    </View>
  );
}

const statusColors = {
  success: token.successStrong,
  warning: token.warningStrong,
  danger: token.dangerStrong,
  neutral: token.textTertiary,
} as const;

function ParticipantListItemComponent({
  entityKey,
  id,
  ticketId,
  name,
  ticketLabel,
  bibNumber,
  shirtSize,
  isConfirmed,
  isPendingSync,
  isConflict,
  syncStatus,
  lockedByOther,
  alerts = [],
  onPrimaryAction,
  onEdit,
  onDismissConflict,
}: ParticipantListItemProps) {
  const state = getParticipantListState({
    isConfirmed,
    lockedByOther,
    isConflict,
    isPendingSync,
    syncStatus: syncStatus === "pending" || syncStatus === "sending" || syncStatus === "failed" ? syncStatus : null,
  });
  const statusTone = state.statusTone as keyof typeof statusColors;
  const statusColor = statusColors[statusTone] ?? statusColors.neutral;
  const initials = name?.trim()
    ? name.split(" ").slice(0, 2).map((part) => part[0]).join("").toUpperCase()
    : "—";
  const hasAlerts = alerts.length > 0;
  const borderColor = statusTone === "danger" || hasAlerts
    ? token.dangerStrong
    : statusTone === "warning"
      ? token.warningStrong
      : statusTone === "success"
        ? token.successStrong
        : token.borderSubtle;
  const iconName = state.showDismissConflict
    ? "alert-circle-outline"
    : lockedByOther
      ? "lock-closed-outline"
      : isConfirmed
        ? "checkmark-outline"
        : "arrow-forward";

  return (
    <View
      style={styles.card}
      testID={`participant-list-item-${id}`}
    >
      <View pointerEvents="none" style={[styles.statusRail, { backgroundColor: borderColor }]} />
      <View style={styles.mainRow}>
        <View style={[styles.avatar, hasAlerts && styles.alertAvatar]} testID={`participant-alert-icon-${id}`}>
          {hasAlerts ? <Ionicons name="warning-outline" size={19} color={token.dangerStrong} /> : <Text style={styles.avatarText}>{initials}</Text>}
        </View>
        <View style={styles.info}>
          <Text style={styles.name} numberOfLines={2}>{name ?? "—"}</Text>
          <Text style={styles.ticket} numberOfLines={1}>
            {bibNumber == null ? ticketLabel : `Peito #${bibNumber} · ${ticketLabel}`}
          </Text>
          <View style={styles.statusPill}>
            <Text style={[styles.status, { color: statusColor }]} numberOfLines={1}>
              {state.statusLabel ?? "Aguardando"}
            </Text>
          </View>
        </View>
        {state.showDismissConflict ? (
          <Button
            testID={`participant-dismiss-${ticketId}`}
            variant="outline"
            size="sm"
            onPress={() => onDismissConflict(ticketId)}
            accessibilityLabel="Dispensar conflito"
            style={styles.dismissButton}
          >
            Dispensar
          </Button>
        ) : (
          <Button
            testID={`participant-confirm-${id}`}
            variant="outline"
            onPress={() => onPrimaryAction(entityKey)}
            isDisabled={state.primaryActionDisabled}
            accessibilityLabel={state.primaryActionLabel}
            style={styles.actionButton}
          >
            <Ionicons name={iconName} size={20} color={isConfirmed ? token.successStrong : statusColor} />
          </Button>
        )}
      </View>

      {hasAlerts ? (
        <View style={styles.alertBox}>
          <Ionicons name="warning-outline" size={14} color={token.dangerStrong} />
          <View style={styles.alertCopy}>
            {alerts.map((alert) => (
              <Text key={`${id}-${alert.code}-${alert.message}`} style={styles.alertText}>{alert.message}</Text>
            ))}
          </View>
        </View>
      ) : null}

      <View style={styles.footer}>
        <View style={styles.kitDetails}>
          <Text style={styles.detailText}>Camiseta <Text style={styles.detailStrong}>{shirtSize ?? "-"}</Text></Text>
          {bibNumber != null ? <Text style={styles.detailText}>Nº <Text style={styles.detailStrong}>{bibNumber}</Text></Text> : null}
        </View>
        <Button
          testID={`participant-edit-${id}`}
          variant="ghost"
          size="sm"
          onPress={() => onEdit(entityKey)}
          isDisabled={isConfirmed || state.primaryActionDisabled}
          accessibilityLabel={`Editar ${name ?? "participante"}`}
          style={styles.editButton}
        >
          Editar
        </Button>
      </View>
    </View>
  );
}

export const ParticipantListItem = memo(ParticipantListItemComponent);

const styles = StyleSheet.create({
  card: { marginBottom: 9, padding: 0, backgroundColor: token.surface, borderWidth: 1, borderColor: token.borderSubtle, borderRadius: 13 },
  // Keep the rail inside the card's border box so rounded corners remain visible
  // without relying on overflow clipping (which is unsafe for dynamic cards).
  statusRail: { position: "absolute", left: 1, top: 1, bottom: 1, width: 3, borderTopLeftRadius: 11, borderBottomLeftRadius: 11 },
  placeholderCard: { minHeight: 132, paddingHorizontal: 16, paddingVertical: 18, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 9 },
  placeholderText: { color: token.textTertiary, fontSize: 12, fontWeight: "600" },
  mainRow: { paddingHorizontal: 12, paddingVertical: 14, flexDirection: "row", alignItems: "flex-start", gap: 11 },
  avatar: { width: 38, height: 38, flexShrink: 0, borderRadius: 10, backgroundColor: token.surfaceMuted, alignItems: "center", justifyContent: "center" },
  alertAvatar: { backgroundColor: token.dangerSurface },
  avatarText: { color: token.textTertiary, fontSize: 12, fontWeight: "800" },
  info: { flex: 1, minWidth: 0 },
  name: { color: token.textPrimary, fontSize: 14.5, lineHeight: 19, fontWeight: "800", letterSpacing: -0.25 },
  ticket: { color: token.textTertiary, fontSize: 11.5, lineHeight: 16, marginTop: 5 },
  statusPill: { alignSelf: "flex-start", marginTop: 8, paddingHorizontal: 9, paddingVertical: 4, borderRadius: 999, backgroundColor: token.surfaceMuted },
  status: { fontSize: 10, lineHeight: 13, fontWeight: "800" },
  actionButton: { width: 44, minWidth: 44, height: 44, minHeight: 44, paddingHorizontal: 0, paddingVertical: 0, flexShrink: 0, borderColor: token.borderSubtle },
  dismissButton: { minHeight: 38, paddingHorizontal: 10, flexShrink: 0 },
  alertBox: { marginLeft: 61, marginRight: 12, marginBottom: 12, flexDirection: "row", alignItems: "flex-start", gap: 7 },
  alertCopy: { flex: 1 },
  alertText: { color: token.dangerStrong, fontSize: 11, lineHeight: 16 },
  footer: { minHeight: 48, marginLeft: 61, marginRight: 12, paddingVertical: 10, borderTopWidth: 1, borderTopColor: token.borderSubtle, flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 9 },
  kitDetails: { flex: 1, flexDirection: "row", alignItems: "center", flexWrap: "wrap", gap: 10 },
  detailText: { color: token.textTertiary, fontSize: 10.5 },
  detailStrong: { color: token.textPrimary, fontWeight: "800" },
  editButton: { minHeight: 32, paddingHorizontal: 0, paddingVertical: 5 },
});
