import Ionicons from "@expo/vector-icons/Ionicons";
import { Modal, ScrollView, StyleSheet, Text, View } from "react-native";
import { Pressable } from "@/lib/primitives";

import type { PendingConfirmItem } from "@/lib/takeout-queue";
import { semanticLightTokens as token } from "@/theme/tokens";

type Props = { visible: boolean; items: PendingConfirmItem[]; onClose: () => void };

export function SyncQueueSheet({ visible, items, onClose }: Props) {
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <Pressable style={styles.dismissArea} onPress={onClose} accessibilityLabel="Fechar fila de sincronização" />
        <View style={styles.sheet}>
          <View style={styles.heading}>
            <Pressable style={styles.closeButton} onPress={onClose} accessibilityLabel="Fechar">
              <Ionicons name="close" size={22} color={token.textTertiary} />
            </Pressable>
            <View style={styles.headingCopy}>
              <Text style={styles.title}>Fila de sincronização</Text>
              <Text style={styles.subtitle}>{items.length ? `${items.length} registro(s) aguardando sincronização` : "Tudo sincronizado"}</Text>
            </View>
          </View>
          <ScrollView contentContainerStyle={styles.list} contentInsetAdjustmentBehavior="automatic">
            {items.length ? items.map((item) => <QueueItem key={item.request_id} item={item} />) : <Text style={styles.empty}>Não há operações pendentes para este evento.</Text>}
          </ScrollView>
          <Pressable style={styles.closeFooter} onPress={onClose} accessibilityRole="button"><Text style={styles.closeFooterText}>Fechar</Text></Pressable>
        </View>
      </View>
    </Modal>
  );
}

function QueueItem({ item }: { item: PendingConfirmItem }) {
  const status = item.status === "sending" ? "Enviando" : item.status === "failed" ? "Falha" : item.status === "conflict" ? "Conflito" : "A sincronizar";
  const color = item.status === "failed" || item.status === "conflict" ? token.dangerStrong : item.status === "sending" ? token.info : token.warningStrong;
  return <View style={styles.item}><View style={styles.itemIcon}><Ionicons name={item.status === "failed" || item.status === "conflict" ? "warning-outline" : "sync-outline"} size={18} color={color} /></View><View style={styles.itemCopy}><Text style={styles.itemTitle}>Peito #{item.ticket_id}</Text><Text style={styles.itemDetail}>Operação local preservada</Text></View><Text style={[styles.itemStatus, { color }]}>{status}</Text></View>;
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, justifyContent: "flex-end", backgroundColor: token.overlay }, dismissArea: { flex: 1 },
  sheet: { maxHeight: "78%", paddingTop: 16, paddingHorizontal: 20, paddingBottom: 20, backgroundColor: token.surface, borderTopLeftRadius: 22, borderTopRightRadius: 22 },
  heading: { flexDirection: "row", alignItems: "flex-start", gap: 12, paddingBottom: 16, borderBottomWidth: 1, borderBottomColor: token.borderSubtle }, closeButton: { width: 43, height: 43, borderRadius: 10, borderWidth: 1, borderColor: token.borderSubtle, alignItems: "center", justifyContent: "center" }, headingCopy: { flex: 1, minWidth: 0, paddingTop: 2 }, title: { color: token.textPrimary, fontSize: 20, lineHeight: 25, fontWeight: "800" }, subtitle: { color: token.textTertiary, fontSize: 12, lineHeight: 18, marginTop: 3 },
  list: { gap: 10, paddingVertical: 16 }, item: { minHeight: 64, padding: 12, borderWidth: 1, borderColor: token.borderSubtle, borderRadius: 10, flexDirection: "row", alignItems: "center", gap: 10 }, itemIcon: { width: 32, height: 32, borderRadius: 9, backgroundColor: token.surfaceMuted, alignItems: "center", justifyContent: "center" }, itemCopy: { flex: 1, minWidth: 0 }, itemTitle: { color: token.textPrimary, fontSize: 13, fontWeight: "800" }, itemDetail: { color: token.textTertiary, fontSize: 11, marginTop: 3 }, itemStatus: { fontSize: 10, fontWeight: "800" }, empty: { color: token.textTertiary, fontSize: 13, lineHeight: 20, textAlign: "center", paddingVertical: 28 }, closeFooter: { minHeight: 47, borderWidth: 1, borderColor: token.borderSubtle, borderRadius: 10, alignItems: "center", justifyContent: "center" }, closeFooterText: { color: token.textPrimary, fontSize: 13, fontWeight: "800" },
});
