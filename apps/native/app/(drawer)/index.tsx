import { useTakeoutConnection } from "@/contexts/takeout-connection-context";
import { useQuery } from "@tanstack/react-query";
import { Link, useRouter } from "expo-router";

import {
  ConnectionStatusCard,
  EventsList,
} from "@/components/mobile/home";
import { AppShell, Button, ScreenContainer, Spinner, TopBar } from "@/components/ui";
import { Text, View, ScrollView, StyleSheet } from "react-native";

export default function Home() {
  const router = useRouter();
  const {
    isPaired,
    isLoading: connectionLoading,
    isReachable,
    api,
    checkReachability,
  } = useTakeoutConnection();
  const eventsQuery = useQuery({
    queryKey: ["takeout-events"],
    queryFn: () =>
      api ? api.getEvents() : Promise.reject(new Error("No API")),
    enabled: !!api && isPaired && isReachable,
    refetchInterval: 15_000,
  });

  if (connectionLoading && !isPaired) {
    return (
      <ScreenContainer mode="static">
        <View style={{ flex: 1, justifyContent: "center", alignItems: "center" }}>
          <Spinner size="large" />
          <Text style={{ color: "#6b7280", marginTop: 12 }}>Conectando...</Text>
        </View>
      </ScreenContainer>
    );
  }

  if (!isPaired) {
    return (
      <ScreenContainer mode="static">
        <TopBar title="ASSEEMG Retira - Mobile" />
        <View style={{ flex: 1, paddingHorizontal: 16, paddingTop: 16 }}>
          <View
            style={{
              borderWidth: 1,
              borderColor: "#e5e7eb",
              borderRadius: 16,
              padding: 24,
              backgroundColor: "#f9fafb",
              marginBottom: 24,
            }}
          >
            <Text style={{ color: "#111827", fontWeight: "600", fontSize: 18, marginBottom: 8 }}>
              Sem conexão com o desktop
            </Text>
            <Text style={{ color: "#6b7280", fontSize: 14, marginBottom: 24 }}>
              Conecte ao app Takeout Desktop na mesma rede local para iniciar.
            </Text>
            <Link href="/pair" asChild>
              <Button testID="home-pair-cta" width="100%">
                Parear com o Desktop
              </Button>
            </Link>
          </View>
          <Text style={{ color: "#6b7280", fontSize: 14 }}>
            Escaneie o QR Code exibido no app desktop ou insira a URL manualmente.
          </Text>
        </View>
      </ScreenContainer>
    );
  }

  const events = eventsQuery.data ?? [];
  const showEventsLoading = connectionLoading || eventsQuery.isLoading;

  return (
    <AppShell active="events">
      <ScrollView
        contentInsetAdjustmentBehavior="automatic"
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={styles.content}
      >
        <Text style={styles.kicker}>Área de atendimento</Text>
        <Text style={styles.title}>Eventos</Text>
        <Text style={styles.subtitle}>Selecione um evento para iniciar a retirada de kits.</Text>

        <ConnectionStatusCard
          isReachable={isReachable}
          isConnecting={connectionLoading}
          onRetry={() => checkReachability()}
        />

        <View style={styles.sectionHeading}>
          <Text style={styles.sectionTitle}>Eventos disponíveis</Text>
          <Text style={styles.sectionMeta}>{events.length} {events.length === 1 ? "evento" : "eventos"}</Text>
        </View>

        <EventsList
          isLoading={showEventsLoading}
          events={events}
          isLive={isReachable}
          onOpenEvent={(eventId) => router.push(`/(drawer)/events/${eventId}`)}
          onPair={() => router.push("/pair")}
        />
      </ScrollView>
    </AppShell>
  );
}

const styles = StyleSheet.create({
  content: { paddingHorizontal: 18, paddingTop: 26, paddingBottom: 40, width: "100%", maxWidth: 940, alignSelf: "center" },
  kicker: { color: "#c93647", fontSize: 11, fontWeight: "800", letterSpacing: 0.7, textTransform: "uppercase" },
  title: { color: "#151a20", fontSize: 26, lineHeight: 31, fontWeight: "800", letterSpacing: -1.4, marginTop: 7 },
  subtitle: { color: "#64707e", fontSize: 13, lineHeight: 20, marginTop: 8 },
  sectionHeading: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 12, marginTop: 29, marginBottom: 13 },
  sectionTitle: { color: "#151a20", fontSize: 15, fontWeight: "800", letterSpacing: -0.3 },
  sectionMeta: { color: "#7d8793", fontSize: 11 },
});
