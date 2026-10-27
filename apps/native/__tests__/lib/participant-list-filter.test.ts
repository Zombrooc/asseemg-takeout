import { matchesParticipantListFilter } from "@/lib/participant-list-filter";
import type { ParticipantEntitySnapshot } from "@/lib/participant-store";

function snapshot(overrides: Partial<ParticipantEntitySnapshot> = {}): ParticipantEntitySnapshot {
  return {
    key: "event\u001fjson_sync\u001fticket",
    eventId: "event",
    sourceType: "json_sync",
    entityId: "ticket",
    participant: { id: "participant", name: "Ana", cpf: null, checkinDone: false } as ParticipantEntitySnapshot["participant"],
    authoritativeCheckin: false,
    syncStatus: "idle",
    operationId: null,
    lockDeviceId: null,
    lockExpiresAt: null,
    lockSeq: 0,
    alerts: [],
    lastSeq: 0,
    ...overrides,
  };
}

describe("participant list filters", () => {
  it("separates delivered, queued and alert states", () => {
    expect(matchesParticipantListFilter(snapshot({ authoritativeCheckin: true }), "delivered")).toBe(true);
    expect(matchesParticipantListFilter(snapshot({ syncStatus: "pending" }), "sync")).toBe(true);
    expect(matchesParticipantListFilter(snapshot({ syncStatus: "sending" }), "sync")).toBe(true);
    expect(matchesParticipantListFilter(snapshot({ syncStatus: "failed" }), "alerts")).toBe(true);
    expect(matchesParticipantListFilter(snapshot({ syncStatus: "conflict" }), "alerts")).toBe(true);
  });

  it("does not treat an idle participant as delivered or alerting", () => {
    const item = snapshot();
    expect(matchesParticipantListFilter(item, "all")).toBe(true);
    expect(matchesParticipantListFilter(item, "delivered")).toBe(false);
    expect(matchesParticipantListFilter(item, "sync")).toBe(false);
    expect(matchesParticipantListFilter(item, "alerts")).toBe(false);
  });
});
