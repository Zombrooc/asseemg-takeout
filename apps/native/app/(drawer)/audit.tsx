import { AuditFilters, AuditListItem, type StatusFilter } from "@/components/mobile/audit";
import { AppShell, Button, ScreenContainer, Spinner } from "@/components/ui";
import { useTakeoutConnection } from "@/contexts/takeout-connection-context";
import { useTakeoutRealtime } from "@/lib/takeout-realtime";
import { FlashList } from "@shopify/flash-list";
import { useQuery } from "@tanstack/react-query";
import { Link, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { StyleSheet, Text, TextInput, View } from "react-native";

export default function AuditScreen() {
  const { eventId: requestedEventId } = useLocalSearchParams<{ eventId?: string }>();
  const { api, isPaired, isReachable, baseUrl, deviceId, accessToken } = useTakeoutConnection();
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("ALL");
  const [search, setSearch] = useState("");

  const eventsQuery = useQuery({
    queryKey: ["takeout-events"],
    queryFn: () => (api ? api.getEvents() : Promise.reject(new Error("No API"))),
    enabled: !!api && isPaired && isReachable,
  });

  const event = eventsQuery.data?.find((item) => item.eventId === requestedEventId)
    ?? eventsQuery.data?.[0]
    ?? null;
  const eventId = requestedEventId ?? event?.eventId ?? null;

  useTakeoutRealtime(eventId ?? undefined, baseUrl, deviceId, accessToken);

  const auditQuery = useQuery({
    queryKey: ["takeout-audit", eventId, statusFilter],
    queryFn: () => api && eventId
      ? api.getAudit({ eventId, ...(statusFilter === "ALL" ? {} : { status: statusFilter }) })
      : Promise.reject(new Error("No API")),
    enabled: !!api && !!eventId && isReachable,
  });
  const normalizedSearch = search.trim().normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLocaleLowerCase("pt-BR");
  const normalizedCpfSearch = normalizedSearch.replace(/\D/g, "");
  const filteredAudit = (auditQuery.data ?? []).filter((item) => {
    if (!normalizedSearch) return true;
    const name = (item.participant_name ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLocaleLowerCase("pt-BR");
    const cpf = (item.participant_cpf ?? "").replace(/\D/g, "");
    return name.includes(normalizedSearch) || (!!normalizedCpfSearch && cpf.includes(normalizedCpfSearch));
  });

  if (!isPaired) {
    return (
      <ScreenContainer mode="static">
        <View style={styles.unpairedContent}>
          <Text style={styles.unpairedTitle}>Histórico</Text>
          <Text style={styles.unpairedCopy}>
            Pareie com o desktop para consultar a auditoria das retiradas.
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
            Consulte os registros de auditoria das retiradas do evento selecionado.
          </Text>
        </View>
        <View style={styles.eventCard}>
          <View style={styles.eventCardHeader}>
            <Text style={styles.eventName} numberOfLines={2}>
              {event?.name ?? eventId ?? "Selecione um evento"}
            </Text>
            <Text style={styles.eventMeta}>
              {filteredAudit.length} {filteredAudit.length === 1 ? "registro" : "registros"} de auditoria
            </Text>
            <TextInput
              accessibilityLabel="Buscar por nome ou CPF do participante"
              placeholder="Buscar participante por nome ou CPF"
              value={search}
              onChangeText={setSearch}
              autoCapitalize="none"
              style={styles.search}
              testID="audit-participant-search"
            />
            <View style={styles.filters}>
              <AuditFilters value={statusFilter} onChange={setStatusFilter} />
            </View>
          </View>
          <FlashList
            data={filteredAudit}
            keyExtractor={(item) => item.request_id}
            renderItem={({ item }) => <AuditListItem item={item} />}
            ListEmptyComponent={<AuditEmptyState isLoading={auditQuery.isLoading || eventsQuery.isLoading} hasEvent={!!eventId} hasSearch={!!search.trim()} />}
            contentContainerStyle={styles.listContent}
            style={styles.list}
          />
        </View>
      </View>
    </AppShell>
  );
}

function AuditEmptyState({ isLoading, hasEvent, hasSearch }: { isLoading: boolean; hasEvent: boolean; hasSearch: boolean }) {
  if (isLoading) {
    return (
      <View style={styles.emptyState}>
        <Spinner size="large" />
        <Text style={styles.emptyCopy}>Carregando histórico de auditoria...</Text>
      </View>
    );
  }

  return (
    <View style={styles.emptyState}>
      <Text style={styles.emptyTitle}>{hasSearch ? "Nenhum resultado para a busca" : hasEvent ? "Nenhum registro de auditoria" : "Nenhum evento disponível"}</Text>
      <Text style={styles.emptyCopy}>
        {hasEvent
          ? "As confirmações, duplicidades e reversões aparecerão aqui."
          : "Importe ou selecione um evento no desktop para consultar o histórico."}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: "#ffffff" },
  list: { flex: 1 },
  listContent: { padding: 12, paddingBottom: 20, gap: 8 },
  headerContent: { paddingHorizontal: 18, paddingTop: 26, paddingBottom: 16 },
  kicker: { color: "#c93647", fontSize: 11, lineHeight: 14, fontWeight: "800", letterSpacing: 0.7 },
  title: { marginTop: 7, color: "#151a20", fontSize: 26, lineHeight: 31, fontWeight: "800", letterSpacing: -1.4 },
  subtitle: { marginTop: 8, color: "#64707e", fontSize: 13, lineHeight: 20 },
  eventCard: { flex: 1, minHeight: 0, marginHorizontal: 18, marginBottom: 16, borderWidth: 1, borderColor: "#e0e5ea", borderRadius: 13, backgroundColor: "#ffffff" },
  eventCardHeader: { paddingHorizontal: 17, paddingVertical: 16, borderBottomWidth: 1, borderBottomColor: "#e7eaee" },
  eventName: { color: "#151a20", fontSize: 14, lineHeight: 19, fontWeight: "800" },
  eventMeta: { marginTop: 5, color: "#64707e", fontSize: 12, lineHeight: 16 },
  filters: { marginTop: 14 },
  search: { marginTop: 14, height: 44, borderWidth: 1, borderColor: "#e0e5ea", borderRadius: 9, paddingHorizontal: 12, color: "#151a20", fontSize: 14 },
  emptyState: { minHeight: 180, paddingHorizontal: 24, alignItems: "center", justifyContent: "center", gap: 9 },
  emptyTitle: { color: "#151a20", fontSize: 15, fontWeight: "800", textAlign: "center" },
  emptyCopy: { color: "#64707e", fontSize: 12, lineHeight: 18, textAlign: "center" },
  unpairedContent: { flex: 1, padding: 16, paddingTop: 24 },
  unpairedTitle: { marginBottom: 8, color: "#151a20", fontSize: 24, fontWeight: "800" },
  unpairedCopy: { marginBottom: 24, color: "#64707e", lineHeight: 20 },
});
