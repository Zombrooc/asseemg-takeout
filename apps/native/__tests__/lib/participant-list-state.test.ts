import { getParticipantListState } from "../../lib/participant-list-state";

describe("participant-list-state", () => {
  it("prioritizes confirmed over all other flags", () => {
    const state = getParticipantListState({ isConfirmed: true, lockedByOther: true, isConflict: true, isPendingSync: true });
    expect(state).toMatchObject({ statusLabel: "Check-in feito", statusTone: "success", primaryActionLabel: "Visualizar dados", primaryActionDisabled: false, showDismissConflict: false });
  });

  it("renders the compact locked state", () => {
    const state = getParticipantListState({ isConfirmed: false, lockedByOther: true, isConflict: true, isPendingSync: true });
    expect(state).toMatchObject({ statusLabel: "Em atendimento", statusTone: "warning", primaryActionLabel: "Em atendimento", primaryActionDisabled: true });
  });

  it("renders conflict and failure as actionable alert states", () => {
    expect(getParticipantListState({ isConfirmed: false, lockedByOther: false, isConflict: true, isPendingSync: true })).toMatchObject({ statusLabel: "Conflito", statusTone: "danger", showDismissConflict: true });
    expect(getParticipantListState({ isConfirmed: false, lockedByOther: false, isConflict: false, isPendingSync: false, syncStatus: "failed" })).toMatchObject({ statusLabel: "Falha de sincronização", statusTone: "danger", primaryActionDisabled: true });
  });

  it("renders compact pending and sending labels", () => {
    expect(getParticipantListState({ isConfirmed: false, lockedByOther: false, isConflict: false, isPendingSync: true })).toMatchObject({ statusLabel: "A sincronizar", statusTone: "warning" });
    expect(getParticipantListState({ isConfirmed: false, lockedByOther: false, isConflict: false, isPendingSync: true, syncStatus: "sending" })).toMatchObject({ statusLabel: "Sincronizando", primaryActionLabel: "Sincronizando" });
  });

  it("returns default state when no flags are active", () => {
    expect(getParticipantListState({ isConfirmed: false, lockedByOther: false, isConflict: false, isPendingSync: false })).toMatchObject({ statusLabel: null, statusTone: null, primaryActionLabel: "Fazer check-in", primaryActionDisabled: false, showDismissConflict: false });
  });
});
