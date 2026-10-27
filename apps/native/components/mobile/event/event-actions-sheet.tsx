import Ionicons from "@expo/vector-icons/Ionicons";
import { Modal, StyleSheet, Text, View } from "react-native";
import { Pressable } from "@/lib/primitives";

import { semanticLightTokens as token } from "@/theme/tokens";

type Props = {
  visible: boolean;
  canCreateReservation: boolean;
  onClose: () => void;
  onHistory: () => void;
  onQueue: () => void;
  onCreateReservation: () => void;
};

export function EventActionsSheet({
  visible,
  canCreateReservation,
  onClose,
  onHistory,
  onQueue,
  onCreateReservation,
}: Props) {
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <Pressable style={styles.dismissArea} onPress={onClose} accessibilityLabel="Fechar ações do evento" />
        <View style={styles.sheet}>
          <View style={styles.heading}>
            <Pressable style={styles.closeButton} onPress={onClose} accessibilityLabel="Fechar">
              <Ionicons name="close" size={22} color={token.textTertiary} />
            </Pressable>
            <View style={styles.headingCopy}>
              <Text style={styles.title}>Ações do evento</Text>
              <Text style={styles.subtitle}>Ferramentas secundárias de operação.</Text>
            </View>
          </View>
          <View style={styles.actions}>
            <ActionButton icon="time-outline" label="Histórico de entregas" onPress={onHistory} />
            <ActionButton icon="sync-outline" label="Fila de sincronização" onPress={onQueue} />
            {canCreateReservation ? (
              <ActionButton icon="add" label="Cadastrar reserva (legado)" onPress={onCreateReservation} />
            ) : null}
          </View>
          {canCreateReservation ? (
            <Text style={styles.note}>O cadastro de reserva aparece somente em eventos legados com números reservados disponíveis.</Text>
          ) : null}
          <Pressable style={styles.closeFooter} onPress={onClose} accessibilityRole="button">
            <Text style={styles.closeFooterText}>Fechar</Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}

function ActionButton({ icon, label, onPress }: { icon: keyof typeof Ionicons.glyphMap; label: string; onPress: () => void }) {
  return (
    <Pressable style={({ pressed }) => [styles.actionButton, pressed && styles.pressed]} onPress={onPress} accessibilityRole="button">
      <Ionicons name={icon} size={19} color={token.textSecondary} />
      <Text style={styles.actionLabel}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, justifyContent: "flex-end", backgroundColor: token.overlay },
  dismissArea: { flex: 1 },
  sheet: { paddingTop: 16, paddingHorizontal: 20, paddingBottom: 20, backgroundColor: token.surface, borderTopLeftRadius: 22, borderTopRightRadius: 22 },
  heading: { flexDirection: "row", alignItems: "flex-start", gap: 12, paddingBottom: 16, borderBottomWidth: 1, borderBottomColor: token.borderSubtle },
  closeButton: { width: 43, height: 43, borderRadius: 10, borderWidth: 1, borderColor: token.borderSubtle, alignItems: "center", justifyContent: "center" },
  headingCopy: { flex: 1, minWidth: 0, paddingTop: 2 },
  title: { color: token.textPrimary, fontSize: 21, lineHeight: 26, fontWeight: "800" },
  subtitle: { color: token.textTertiary, fontSize: 12, lineHeight: 18, marginTop: 3 },
  actions: { gap: 10, paddingTop: 18 },
  actionButton: { minHeight: 48, paddingHorizontal: 14, borderWidth: 1, borderColor: token.borderSubtle, borderRadius: 10, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 9 },
  actionLabel: { color: token.textPrimary, fontSize: 13, fontWeight: "800" },
  note: { color: token.textTertiary, fontSize: 12, lineHeight: 19, marginTop: 10 },
  closeFooter: { minHeight: 47, marginTop: 18, borderWidth: 1, borderColor: token.borderSubtle, borderRadius: 10, alignItems: "center", justifyContent: "center" },
  closeFooterText: { color: token.textPrimary, fontSize: 13, fontWeight: "800" },
  pressed: { opacity: 0.72 },
});
