import { getHistoryParticipantStatus } from "@/lib/history-participant-status";

const base = {
  authoritativeCheckin: false,
  syncStatus: "idle" as const,
  lockDeviceId: null,
};

describe("history participant status", () => {
  it("shows authoritative check-ins as delivered", () => {
    expect(getHistoryParticipantStatus({ ...base, authoritativeCheckin: true }).label).toBe("Entregue");
  });

  it("shows local pending work as waiting for synchronization", () => {
    expect(getHistoryParticipantStatus({ ...base, syncStatus: "pending" }).label).toBe("A sincronizar");
    expect(getHistoryParticipantStatus({ ...base, syncStatus: "sending" }).detail).toBe("Aguardando sincronização");
  });

  it("shows a lock owned by another device as in service", () => {
    expect(getHistoryParticipantStatus({ ...base, lockDeviceId: "other-device" }, "this-device").label)
      .toBe("Em atendimento");
  });

  it("prioritizes conflict over the default waiting state", () => {
    const status = getHistoryParticipantStatus({ ...base, syncStatus: "conflict" });
    expect(status.label).toBe("Conflito");
    expect(status.icon).toBe("alert-circle-outline");
  });

  it("shows failed operations as actionable failures", () => {
    expect(getHistoryParticipantStatus({ ...base, syncStatus: "failed" }).label).toBe("Falho");
  });
});
