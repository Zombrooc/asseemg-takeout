import { useTakeoutConnection } from "@/contexts/takeout-connection-context";
import { AppShell, Button, Card } from "@/components/ui";
import { useRouter } from "expo-router";
import { StyleSheet, Text, View } from "react-native";

export default function SettingsScreen() {
  const router = useRouter();
  const { isPaired, baseUrl, clearConnection } = useTakeoutConnection();

  return (
    <AppShell active="settings">
      <View style={{ paddingHorizontal: 18, paddingTop: 26, paddingBottom: 18, flex: 1, maxWidth: 940, width: "100%", alignSelf: "center" }}>
        <Text style={{ color: "#c93647", fontSize: 11, fontWeight: "800", letterSpacing: 0.7, textTransform: "uppercase" }}>
          Dispositivo
        </Text>
        <Text style={{ fontSize: 26, lineHeight: 31, fontWeight: "800", letterSpacing: -1.4, color: "#151a20", marginTop: 7 }}>
          Ajustes
        </Text>
        <Text style={{ color: "#64707e", fontSize: 13, lineHeight: 20, marginTop: 8, marginBottom: 17 }}>
          Conexão e informações do app.
        </Text>

        {isPaired ? (
          <>
            <Card style={styles.connectionCard}>
              <Text style={{ color: "#1d232a", fontSize: 14, fontWeight: "800" }}>Conexão</Text>
              <View style={styles.connectionRow}>
                <View style={styles.connectionContent}>
                  <View style={styles.connectionIcon}>
                    <Text style={styles.connectionIconText}>✓</Text>
                  </View>
                  <View style={styles.connectionCopy}>
                    <Text style={styles.connectionTitle}>Desktop pareado</Text>
                <Text style={styles.connectionUrl} numberOfLines={1} ellipsizeMode="middle">
                  {baseUrl || "—"}
                </Text>
              </View>
                  </View>
              </View>
              <Button
                testID="settings-unpair"
                variant="secondary"
                onPress={async () => {
                  await clearConnection();
                  router.replace("/pair");
                }}
                style={styles.unpairButton}
              >
                Desparear dispositivo
              </Button>
            </Card>
          </>
        ) : (
          <Text style={{ color: "#6b7280" }}>
            Não pareado. Use a tela inicial ou Parear para conectar ao desktop.
          </Text>
        )}
      </View>
    </AppShell>
  );
}

const styles = StyleSheet.create({
  connectionCard: { padding: 17, marginTop: 0 },
  connectionRow: { minHeight: 72, paddingVertical: 12, borderTopWidth: 1, borderBottomWidth: 1, borderColor: "#e7eaee", marginTop: 12, justifyContent: "center" },
  connectionContent: { flexDirection: "row", alignItems: "center", gap: 10 },
  connectionIcon: { display: "none" },
  connectionIconText: { color: "#13845c", fontSize: 18, fontWeight: "800" },
  connectionCopy: { flex: 1, minWidth: 0 },
  connectionTitle: { color: "#1d232a", fontSize: 13, fontWeight: "700" },
  connectionUrl: { color: "#64707e", fontSize: 11, marginTop: 5 },
  unpairButton: { marginTop: 16, alignSelf: "stretch", minHeight: 43, borderRadius: 9 },
});
