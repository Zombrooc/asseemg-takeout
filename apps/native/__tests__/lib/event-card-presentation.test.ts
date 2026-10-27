import { getEventCardPresentation } from "@/lib/event-card-presentation";

const event = {
  eventId: "event-1",
  name: "Engenharia em Movimento",
  startDate: "2026-11-01",
  endDate: null,
  startTime: null,
  importedAt: "2026-01-01T00:00:00.000Z",
  sourceType: "json_sync" as const,
  archivedAt: null,
};

describe("event card presentation", () => {
  it("creates compact metadata from available event data", () => {
    expect(getEventCardPresentation(event, true)).toMatchObject({
      availabilityLabel: "Ao vivo",
      contextLabel: "Atendimento de kits",
      dateLabel: "1º NOV 2026",
      hasStats: false,
      progress: 0,
    });
  });

  it("shows offline state and clamps a valid progress value", () => {
    expect(
      getEventCardPresentation({ ...event, sourceType: "legacy_csv" }, false, {
        totalParticipants: 20,
        confirmed: 24,
      }),
    ).toMatchObject({
      availabilityLabel: "OFFLINE",
      contextLabel: "Evento importado",
      hasStats: true,
      progress: 100,
    });
  });

  it("does not expose progress from incomplete counters and falls back for invalid dates", () => {
    expect(
      getEventCardPresentation({ ...event, startDate: "not-a-date" }, true, {
        totalParticipants: 10,
      }),
    ).toMatchObject({
      dateLabel: "Data não informada",
      hasStats: false,
      progress: 0,
    });
  });
});
