import type { ParticipantEntitySnapshot } from "@/lib/participant-store";

export type ParticipantListFilter = "all" | "delivered" | "sync" | "alerts";

export const PARTICIPANT_LIST_FILTERS: ReadonlyArray<{
  key: ParticipantListFilter;
  label: string;
}> = [
  { key: "all", label: "Todos" },
  { key: "delivered", label: "Entregues" },
  { key: "sync", label: "A sincronizar" },
  { key: "alerts", label: "Alertas" },
];

export function matchesParticipantListFilter(
  snapshot: ParticipantEntitySnapshot | null,
  filter: ParticipantListFilter,
): boolean {
  if (!snapshot) return false;
  if (filter === "all") return true;
  if (filter === "delivered") return snapshot.authoritativeCheckin;
  if (filter === "sync") {
    return snapshot.syncStatus === "pending" || snapshot.syncStatus === "sending";
  }
  return snapshot.alerts.length > 0 || snapshot.syncStatus === "conflict" || snapshot.syncStatus === "failed";
}
