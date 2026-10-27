import Ionicons from "@expo/vector-icons/Ionicons";
import { StyleSheet } from "react-native";

import type { AuditEvent } from "@/lib/takeout-api-types";
import { getAuditItemTitle } from "@/lib/audit-item-title";
import {
  getAuditActionTimestamp,
  getAuditOperatorName,
  getAuditTicketLabel,
} from "@/lib/audit-item-presentation";
import { formatDateTimeBR } from "@/lib/format-date";
import { Text, View } from "@/lib/primitives";
import { semanticLightTokens as token } from "@/theme/tokens";

type AuditStatusPresentation = {
  label: string;
  icon: keyof typeof Ionicons.glyphMap;
  color: string;
  backgroundColor: string;
  borderColor: string;
};

function getAuditStatusPresentation(status: AuditEvent["status"]): AuditStatusPresentation {
  switch (status) {
    case "CONFIRMED":
      return { label: "Confirmado", icon: "checkmark-circle-outline", color: token.success, backgroundColor: token.successSurface, borderColor: token.successBorder };
    case "DUPLICATE":
      return { label: "Duplicado", icon: "copy-outline", color: token.warning, backgroundColor: token.warningSurface, borderColor: token.warningBorder };
    case "FAILED":
      return { label: "Falho", icon: "alert-circle-outline", color: token.danger, backgroundColor: token.dangerSurface, borderColor: token.dangerBorder };
    case "REVERSED":
      return { label: "Desfeito", icon: "arrow-undo-outline", color: token.textSecondary, backgroundColor: token.surfaceMuted, borderColor: token.borderSubtle };
  }
}

export function AuditListItem({ item }: { item: AuditEvent }) {
  const title = getAuditItemTitle(item);
  const status = getAuditStatusPresentation(item.status);

  return (
    <View style={styles.row} testID={`audit-item-${item.request_id}`}>
      <View style={styles.iconColumn}>
        <Ionicons name={status.icon} size={19} color={status.color} />
      </View>
      <View style={styles.copy}>
        <Text style={styles.name} numberOfLines={1} selectable>
          {title}
        </Text>
        <Text style={styles.ticket} numberOfLines={1} selectable>
          {getAuditTicketLabel(item)}
        </Text>
        <Text style={styles.detail} numberOfLines={1} selectable>
          Operador: {getAuditOperatorName(item)}
        </Text>
        <Text style={styles.detail} numberOfLines={1} selectable>
          {formatDateTimeBR(getAuditActionTimestamp(item))}
        </Text>
      </View>
      <View style={[styles.status, { backgroundColor: status.backgroundColor, borderColor: status.borderColor }]}>
        <Text style={[styles.statusText, { color: status.color }]} numberOfLines={1}>
          {status.label}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    minHeight: 105,
    paddingHorizontal: 16,
    paddingVertical: 14,
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 11,
    backgroundColor: token.surface,
    borderBottomWidth: 1,
    borderBottomColor: token.borderSubtle,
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
