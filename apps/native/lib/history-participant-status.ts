import type { ParticipantSyncStatus } from "@/lib/participant-store";
import { semanticLightTokens as token } from "@/theme/tokens";

export type HistoryParticipantStatus = {
  label: string;
  detail: string;
  color: string;
  backgroundColor: string;
  borderColor: string;
  icon: "checkmark-circle-outline" | "alert-circle-outline" | "time-outline";
};

export type HistoryParticipantStatusInput = {
  authoritativeCheckin: boolean;
  syncStatus: ParticipantSyncStatus;
  lockDeviceId: string | null;
};

export function getHistoryParticipantStatus(
  snapshot: HistoryParticipantStatusInput,
  deviceId: string | null = null,
): HistoryParticipantStatus {
  const lockedByOther = snapshot.lockDeviceId != null && snapshot.lockDeviceId !== deviceId;

  if (snapshot.authoritativeCheckin) {
    return {
      label: "Entregue",
      detail: "Sincronizado com desktop",
      color: token.successStrong,
      backgroundColor: token.successSurface,
      borderColor: token.successBorder,
      icon: "checkmark-circle-outline",
    };
  }

  if (snapshot.syncStatus === "conflict") {
    return {
      label: "Conflito",
      detail: "Verificar situação",
      color: token.dangerStrong,
      backgroundColor: token.dangerSurface,
      borderColor: token.dangerBorder,
      icon: "alert-circle-outline",
    };
  }

  if (lockedByOther) {
    return {
      label: "Em atendimento",
      detail: "Verificar situação",
      color: token.warningStrong,
      backgroundColor: token.warningSurface,
      borderColor: token.warningBorder,
      icon: "time-outline",
    };
  }

  if (snapshot.syncStatus === "pending" || snapshot.syncStatus === "sending") {
    return {
      label: "A sincronizar",
      detail: "Aguardando sincronização",
      color: token.warningStrong,
      backgroundColor: token.warningSurface,
      borderColor: token.warningBorder,
      icon: "time-outline",
    };
  }

  if (snapshot.syncStatus === "failed") {
    return {
      label: "Falho",
      detail: "Verificar situação",
      color: token.dangerStrong,
      backgroundColor: token.dangerSurface,
      borderColor: token.dangerBorder,
      icon: "alert-circle-outline",
    };
  }

  return {
    label: "Aguardando",
    detail: "Verificar situação",
    color: token.warningStrong,
    backgroundColor: token.warningSurface,
    borderColor: token.warningBorder,
    icon: "time-outline",
  };
}
