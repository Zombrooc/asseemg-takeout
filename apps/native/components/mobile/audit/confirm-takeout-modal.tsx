import { Button, Card, Input } from "@/components/ui";
import Ionicons from "@expo/vector-icons/Ionicons";
import { useTakeoutConnection } from "@/contexts/takeout-connection-context";
import { formatDateOnlyBR, parseDateOnlyParts } from "@/lib/format-date";
import { TakeoutApiError } from "@/lib/takeout-api";
import type {
  CustomFormResponseItem,
  EventParticipant,
  ParticipantAlert,
} from "@/lib/takeout-api-types";
import {
  buildTakeoutRetirantePayload,
  buildTakeoutRetirantePayloadJson,
} from "@/lib/takeout-retirante-payload";
import { addToQueue } from "@/lib/takeout-queue";
import { secureOperationId } from "@/lib/takeout-identity";
import { metricNow, recordTakeoutMetric } from "@/lib/takeout-metrics";
import {
  getTakeoutModalParticipantDetails,
  type TakeoutModalParticipant,
  type TakeoutModalSourceType,
} from "@/components/mobile/audit/confirm-takeout-modal.data";
import { useEffect, useRef, useState } from "react";
import {
  KeyboardAvoidingView,
  Keyboard,
  Modal,
  Platform,
  ScrollView,
  useWindowDimensions,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Text, XStack, YStack } from "@/components/ui/stack";
import { semanticLightTokens } from "@/theme/tokens";
import { getConfirmTakeoutModalLayout } from "@/components/mobile/audit/confirm-takeout-modal.layout";
import { Pressable } from "@/lib/primitives";

const LOCK_RENEW_INTERVAL_MS = 15_000;

type SourceType = TakeoutModalSourceType;
type ModalParticipant = TakeoutModalParticipant;

type Props = {
  visible: boolean;
  participant: ModalParticipant | null;
  readOnly?: boolean;
  alerts?: ParticipantAlert[];
  sourceType?: SourceType;
  eventId?: string;
  onClose: () => void;
  onConfirmed: () => void;
  onQueuedOffline?: () => void;
  onConflict?: (ticketId: string) => void;
};

function formatBirthDate(s: string | null | undefined): string {
  return formatDateOnlyBR(s);
}

export function getParticipantBirthDate(participant: ModalParticipant): string | null {
  const raw = participant as ModalParticipant & {
    birth_date?: string | null;
    dataNascimento?: string | null;
  };
  const value = participant.birthDate ?? raw.birth_date ?? raw.dataNascimento ?? null;
  const parts = parseDateOnlyParts(value);
  if (!parts) return null;
  return `${parts.year.toString().padStart(4, "0")}-${parts.month.toString().padStart(2, "0")}-${parts.day.toString().padStart(2, "0")}`;
}

function ageFromBirthDate(s: string | null | undefined): string {
  if (!s) return "-";
  const birthDate = parseDateOnlyParts(s);
  if (!birthDate) return "-";
  const now = new Date();
  let age = now.getFullYear() - birthDate.year;
  if (
    now.getMonth() + 1 < birthDate.month ||
    (now.getMonth() + 1 === birthDate.month && now.getDate() < birthDate.day)
  ) {
    age--;
  }
  return age >= 0 ? String(age) : "-";
}

function formatResponseValue(value: unknown): string {
  if (value == null) return "-";
  if (typeof value === "string" || typeof value === "number") return String(value);
  if (typeof value === "boolean") return value ? "Sim" : "Nao";
  try {
    return JSON.stringify(value);
  } catch {
    return "-";
  }
}

export function ConfirmTakeoutModal({
  visible,
  participant,
  readOnly = false,
  alerts = [],
  sourceType = "json_sync",
  eventId,
  onClose,
  onConfirmed,
  onQueuedOffline,
}: Props) {
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const isTablet = width >= 700;
  const closeIconColor = semanticLightTokens.foreground;
  const { api, deviceId, isReachable } = useTakeoutConnection();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isProxyTakeout, setIsProxyTakeout] = useState(false);
  const [retiranteNome, setRetiranteNome] = useState("");
  const [retiranteCpf, setRetiranteCpf] = useState("");
  const [keyboardState, setKeyboardState] = useState({ height: 0, visible: false });
  const [lockState, setLockState] = useState<"heldByMe" | "heldByOther" | null>(null);
  const renewIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const submittingRef = useRef(false);
  const participantId = participant?.id;

  useEffect(() => {
    if (!visible || !participantId) return;
    setError(null);
    setLoading(false);
    submittingRef.current = false;
    setIsProxyTakeout(false);
    setRetiranteNome("");
    setRetiranteCpf("");
  }, [visible, participantId]);

  useEffect(() => {
    const showEvent = Platform.OS === "ios" ? "keyboardWillShow" : "keyboardDidShow";
    const hideEvent = Platform.OS === "ios" ? "keyboardWillHide" : "keyboardDidHide";
    const showSubscription = Keyboard.addListener(showEvent, (event) => {
      setKeyboardState({ height: event.endCoordinates.height, visible: true });
    });
    const hideSubscription = Keyboard.addListener(hideEvent, () => {
      setKeyboardState({ height: 0, visible: false });
    });
    return () => {
      showSubscription.remove();
      hideSubscription.remove();
    };
  }, []);

  useEffect(() => {
    if (readOnly || !visible || !participantId || !api || !deviceId) {
      setLockState(null);
      return;
    }
    let cancelled = false;
    (async () => {
      try {
        await api.postLocksAcquire(participantId, deviceId);
        if (cancelled) return;
        setLockState("heldByMe");
        renewIntervalRef.current = setInterval(() => {
          api.postLocksRenew(participantId, deviceId).catch(() => {});
        }, LOCK_RENEW_INTERVAL_MS);
      } catch (e) {
        if (cancelled) return;
        if (e instanceof TakeoutApiError && e.status === 409) {
          setLockState("heldByOther");
        } else {
          setLockState(null);
        }
      }
    })();
    return () => {
      cancelled = true;
      if (renewIntervalRef.current) {
        clearInterval(renewIntervalRef.current);
        renewIntervalRef.current = null;
      }
      if (api && deviceId) {
        api.deleteLocksRelease(participantId, deviceId).catch(() => {});
      }
    };
  }, [visible, participantId, api, deviceId, readOnly]);

  const handleClose = () => {
    if (loading || submittingRef.current) return;
    if (participantId && api && deviceId && lockState === "heldByMe") {
      api.deleteLocksRelease(participantId, deviceId).catch(() => {});
    }
    setLockState(null);
    onClose();
  };

  const handleConfirm = async () => {
    if (submittingRef.current) return;
    if (readOnly || !participant || !deviceId) return;
    if (sourceType === "legacy_csv" && !eventId) {
      setError("Event ID ausente para confirmacao legado.");
      return;
    }

    const proxyPayload = buildTakeoutRetirantePayload({
      isProxyTakeout,
      retiranteNome,
      retiranteCpf,
    });
    if (isProxyTakeout && !proxyPayload) {
      setError("Informe o nome do retirante.");
      return;
    }

    const proxyPayloadJson = buildTakeoutRetirantePayloadJson({
      isProxyTakeout,
      retiranteNome,
      retiranteCpf,
    });

    setError(null);
    submittingRef.current = true;
    setLoading(true);
    let requestId: string;
    try {
      requestId = secureOperationId();
    } catch {
      setError("Este dispositivo não oferece geração segura de identificadores.");
      submittingRef.current = false;
      setLoading(false);
      return;
    }

    try {
      // The durable local transaction is the only awaited confirmation step.
      // Transport acknowledgement is reconciled by TakeoutQueueProcessor.
      const commitStartedAt = metricNow();
      await addToQueue({
        request_id: requestId,
        ticket_id: sourceType === "legacy_csv" ? participant.id : (participant as EventParticipant).ticketId,
        participant_id: participant.id,
        event_id: eventId,
        source_type: sourceType,
        device_id: deviceId,
        payload_json: proxyPayloadJson,
      });
      recordTakeoutMetric("local_commit_ms", metricNow() - commitStartedAt);
      api?.deleteLocksRelease(participant.id, deviceId).catch(() => {});
      if (!isReachable) onQueuedOffline?.();
      onConfirmed();
      onClose();
    } catch {
      // Never claim success when the local transaction could not be committed.
      setError("Não foi possível registrar a retirada neste dispositivo.");
      submittingRef.current = false;
      setLoading(false);
    } finally {
      if (submittingRef.current) {
        submittingRef.current = false;
        setLoading(false);
      }
    }
  };

  if (!participant) return null;

  const current = sourceType === "json_sync" ? (participant as EventParticipant) : null;
  const isLockedByOther = lockState === "heldByOther";
  const isRetiranteNomeValid =
    !isProxyTakeout ||
    buildTakeoutRetirantePayload({
      isProxyTakeout,
      retiranteNome,
      retiranteCpf,
    }) != null;
  const canConfirm = !isLockedByOther && isRetiranteNomeValid;
  const birthDate = getParticipantBirthDate(participant);
  const {
    name: participantName,
    cpf: participantCpf,
    ticketType,
    shirtSize,
    windbreakerSize,
    bibNumber,
    ticketIdentifier,
    team,
  } = getTakeoutModalParticipantDetails(participant, sourceType);
  const serviceLabel = readOnly
    ? "Atendimento concluído"
    : isLockedByOther
      ? "Em atendimento por outro dispositivo"
      : lockState === "heldByMe"
        ? "Em atendimento por você"
        : "Validando atendimento";
  const statusLabel = readOnly
    ? "CHECK-IN REALIZADO"
    : isLockedByOther
      ? "ATENDIMENTO INDISPONÍVEL"
      : lockState === "heldByMe"
        ? "CHECK-IN PENDENTE"
        : "VALIDANDO ATENDIMENTO";
  const modalLayout = getConfirmTakeoutModalLayout({
    windowHeight: height,
    keyboardHeight: keyboardState.height,
    isKeyboardVisible: keyboardState.visible,
    insets,
  });

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={handleClose}
    >
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === "ios" ? "padding" : "height"}
      >
        <YStack
          flex={1}
          backgroundColor="$background"
          style={{
            alignItems: "center",
            justifyContent: isTablet ? modalLayout.justifyContent : "flex-start",
            paddingTop: isTablet ? modalLayout.paddingTop : 0,
            paddingBottom: isTablet ? modalLayout.paddingBottom : 0,
            paddingHorizontal: isTablet ? 24 : 0,
            backgroundColor: "transparent",
          }}
        >
          <Pressable
            accessibilityLabel="Fechar conferência"
            onPress={handleClose}
            style={{
              ...({ position: "absolute", inset: 0 } as const),
              backgroundColor: "rgba(27,34,42,0.4)",
            }}
          />

          <YStack
            flex={isTablet ? undefined : 1}
            backgroundColor="#ffffff"
            accessibilityViewIsModal
            style={{
              width: "100%",
              maxWidth: 650,
              height: isTablet ? Math.min(740, modalLayout.cardMaxHeight) : "100%",
              maxHeight: isTablet ? Math.min(740, modalLayout.cardMaxHeight) : "100%",
              alignSelf: "center",
              borderRadius: isTablet ? 17 : 0,
              borderWidth: isTablet ? 1 : 0,
              borderColor: "#e0e3e7",
            }}
          >
            <YStack
              borderBottomWidth={1}
              borderColor="$border"
              backgroundColor="#ffffff"
              style={{ paddingTop: insets.top }}
            >
              <XStack gap="$2" style={{ paddingHorizontal: 18, paddingVertical: 12, alignItems: "flex-start" }}>
                <Pressable
                  testID="takeout-confirm-modal-close"
                  accessibilityRole="button"
                  accessibilityLabel="Fechar conferência"
                  onPress={handleClose}
                  disabled={loading}
                  style={({ pressed }) => ({
                    width: 44,
                    height: 44,
                    minWidth: 44,
                    minHeight: 44,
                    alignItems: "center",
                    justifyContent: "center",
                    borderWidth: 1,
                    borderColor: semanticLightTokens.border,
                    borderRadius: 10,
                    backgroundColor: "#ffffff",
                    opacity: loading ? 0.5 : pressed ? 0.7 : 1,
                  })}
                >
                  <Ionicons name="close" size={26} color={closeIconColor} />
                </Pressable>
                <YStack flex={1} gap="$1" style={{ paddingTop: 4 }}>
                  <Text
                    accessibilityRole="header"
                    accessibilityHint={readOnly ? "Dados do participante" : "Confirmar check-in"}
                    fontSize={21}
                    lineHeight={25}
                    style={{ marginTop: 2 }}
                    fontWeight="800"
                    color="$foreground"
                  >
                    {readOnly ? "Kit entregue" : "Conferência do kit"}
                  </Text>
                  <Text color="$textSecondary" fontSize={11} style={{ marginTop: 7 }}>
                    {readOnly ? "Confira os dados desta retirada." : "Confira os dados antes de entregar o kit."}
                  </Text>
                </YStack>
              </XStack>
              <XStack gap="$2" style={{ paddingHorizontal: 18, paddingTop: 13, paddingBottom: 13, alignItems: "center", flexWrap: "wrap" }}>
                <StatusChip label={serviceLabel} tone={isLockedByOther ? "warning" : "neutral"} />
                <StatusChip label={statusLabel} tone={readOnly ? "success" : isLockedByOther ? "danger" : "accent"} />
              </XStack>
            </YStack>

            <ScrollView
              style={{ flex: 1 }}
              keyboardShouldPersistTaps="handled"
              keyboardDismissMode="on-drag"
              contentContainerStyle={{ padding: 18, paddingBottom: 24, gap: 20 }}
            >
              {alerts.length > 0 ? (
                <YStack
                  testID="takeout-confirm-modal-alerts"
                  gap="$2"
                  borderWidth={1}
                  borderColor="#f0cbd1"
                  backgroundColor="#fff5f6"
                  accessibilityRole="alert"
                  style={{ padding: 12, borderRadius: 11 }}
                >
                  <Text color="$danger" fontSize={14} fontWeight="700">
                    Alertas para este participante
                  </Text>
                  {alerts.map((alert) => (
                    <Text
                      key={`${participant.id}-${alert.code}-${alert.message}`}
                      color="$danger"
                      fontSize={13}
                    >
                      {alert.message}
                    </Text>
                  ))}
                </YStack>
              ) : null}

              <Card
                backgroundColor="#fafafb"
                borderColor="$border"
                testID="takeout-confirm-modal-participant"
                    style={{ padding: 16, borderRadius: 12 }}
              >
                <Text color="$textSecondary" fontSize={10} fontWeight="700" style={{ letterSpacing: 1, textTransform: "uppercase" }}>
                  Participante
                </Text>
                <Text
                  selectable
                  color="$foreground"
                  fontSize={23}
                  lineHeight={28}
                  fontWeight="800"
                  style={{ marginTop: 4 }}
                >
                  {participantName}
                </Text>
                <XStack gap="$2" borderTopWidth={1} borderColor="$border" style={{ marginTop: 12, paddingTop: 12 }}>
                  <Text color="$textSecondary" fontSize={13} fontWeight="700">
                    CPF
                  </Text>
                  <Text selectable color="$foreground" fontSize={15} fontWeight="600" flex={1}>
                    {participantCpf}
                  </Text>
                </XStack>
              </Card>

              <YStack gap="$3">
                <XStack style={{ alignItems: "center", justifyContent: "space-between" }}>
                  <SectionTitle>Dados do kit</SectionTitle>
                  <Text color="$textSecondary" fontSize={11}>
                    Conferir fisicamente
                  </Text>
                </XStack>
                  <XStack
                    testID="takeout-confirm-modal-kit-cards"
                    gap="$2"
                    style={{ width: "100%", alignItems: "stretch", flexWrap: "wrap" }}
                >
                  <KitCard label="Número de peito" value={bibNumber} hero={!isTablet} tablet={isTablet} />
                      <KitCard label="Modalidade" value={ticketType} tablet={isTablet} />
                      <KitCard label="Tamanho da camisa" value={shirtSize} tablet={isTablet} />
                      <KitCard label="Tamanho do Corta Vento" value={windbreakerSize} tablet={isTablet} />
                </XStack>
              </YStack>

              <YStack borderWidth={1} borderColor="$border" backgroundColor="$card" style={{ borderRadius: 11 }}>
                <Text color="$foreground" fontSize={13} fontWeight="700" style={{ paddingHorizontal: 14, paddingTop: 14 }}>
                  Dados do participante
                </Text>
                <YStack style={{ paddingTop: 4 }}>
                  <Row label="Data de nascimento" value={formatBirthDate(birthDate)} />
                  <Row label="Idade" value={ageFromBirthDate(birthDate)} />
                  <Row label="Equipe" value={team} isLast={!current} />
                  {current ? <Row label="Identificação do ingresso" value={ticketIdentifier} isLast={!current?.customFormResponses?.length} /> : null}
                  {current?.customFormResponses?.map((r: CustomFormResponseItem, i: number) => (
                    <Row
                      key={`${r.name}-${i}`}
                      label={r.label || r.name}
                      value={formatResponseValue(r.response)}
                      isLast={i === (current.customFormResponses?.length ?? 0) - 1}
                    />
                  ))}
                </YStack>
              </YStack>

              <YStack gap="$3">
                <SectionTitle>Quem está retirando?</SectionTitle>
                {readOnly ? (
                  <YStack borderWidth={1} borderColor="$border" backgroundColor="$card" style={{ padding: 14, borderRadius: 11 }}>
                    <Text color="$textSecondary" fontSize={14} lineHeight={21}>
                      A retirada já foi confirmada. Consulte o histórico de auditoria para os dados do retirante.
                    </Text>
                  </YStack>
                ) : (
                  <>
                    <XStack gap="$2" accessibilityRole="radiogroup" accessibilityLabel="Quem está retirando o kit?">
                      <Button
                        testID="takeout-confirm-modal-own-toggle"
                        flex={1}
                        variant="outline"
                        style={{
                          minHeight: 49,
                          backgroundColor: !isProxyTakeout ? "#fff4f5" : "#ffffff",
                          borderColor: !isProxyTakeout ? "#db818c" : semanticLightTokens.border,
                        }}
                        accessibilityRole="radio"
                        accessibilityState={{ selected: !isProxyTakeout, disabled: loading }}
                        onPress={() => setIsProxyTakeout(false)}
                        isDisabled={loading}
                      >
                        <Ionicons
                          name={!isProxyTakeout ? "radio-button-on" : "radio-button-off"}
                          size={19}
                          color={!isProxyTakeout ? semanticLightTokens.accent : semanticLightTokens.textSecondary}
                        />
                        <Text color={!isProxyTakeout ? "$accent" : "$textSecondary"} fontSize={13} fontWeight="700">
                          Próprio atleta
                        </Text>
                      </Button>
                      <Button
                        testID="takeout-confirm-modal-proxy-toggle"
                        flex={1}
                        variant="outline"
                        style={{
                          minHeight: 49,
                          backgroundColor: isProxyTakeout ? "#fff4f5" : "#ffffff",
                          borderColor: isProxyTakeout ? "#db818c" : semanticLightTokens.border,
                        }}
                        accessibilityRole="radio"
                        accessibilityState={{ selected: isProxyTakeout, disabled: loading }}
                        onPress={() => setIsProxyTakeout(true)}
                        isDisabled={loading}
                      >
                        <Ionicons
                          name={isProxyTakeout ? "radio-button-on" : "radio-button-off"}
                          size={19}
                          color={isProxyTakeout ? semanticLightTokens.accent : semanticLightTokens.textSecondary}
                        />
                        <Text color={isProxyTakeout ? "$accent" : "$textSecondary"} fontSize={13} fontWeight="700">
                          Outra pessoa
                        </Text>
                      </Button>
                    </XStack>
                    {isProxyTakeout ? (
                      <YStack gap="$2">
                        <Text color="$foreground" fontSize={12} fontWeight="700">
                          Nome completo do retirante *
                        </Text>
                        <Input
                          testID="takeout-confirm-modal-retirante-nome"
                          accessibilityLabel="Nome completo do retirante"
                          value={retiranteNome}
                          onChangeText={setRetiranteNome}
                          placeholder="Nome de quem está retirando"
                          autoCapitalize="words"
                          editable={!loading}
                          style={{ minHeight: 49, borderRadius: 10 }}
                        />
                        <Text color="$foreground" fontSize={12} fontWeight="700">
                          CPF do retirante (opcional)
                        </Text>
                        <Input
                          testID="takeout-confirm-modal-retirante-cpf"
                          accessibilityLabel="CPF do retirante"
                          value={retiranteCpf}
                          onChangeText={setRetiranteCpf}
                          placeholder="000.000.000-00"
                          keyboardType="number-pad"
                          editable={!loading}
                          style={{ minHeight: 49, borderRadius: 10 }}
                        />
                        {!isRetiranteNomeValid ? (
                          <Text color="$danger" fontSize={12} accessibilityRole="alert">
                            Nome do retirante é obrigatório.
                          </Text>
                        ) : null}
                      </YStack>
                    ) : null}
                  </>
                )}
              </YStack>
            </ScrollView>

            <YStack
              borderTopWidth={1}
              borderColor="$border"
              backgroundColor="#ffffff"
              gap="$2"
              style={{
                    paddingHorizontal: 18,
                paddingTop: 12,
                paddingBottom: Math.max(insets.bottom, 12),
              }}
            >
              {error ? (
                <Text color="$danger" fontSize={14} accessibilityRole="alert">
                  {error}
                </Text>
              ) : null}
              {!readOnly ? (
                <Text color="$textSecondary" fontSize={11} lineHeight={17} style={{ marginBottom: 1 }}>
                  O registro será salvo no dispositivo e sincronizado quando possível.
                </Text>
              ) : null}
              <XStack gap="$2">
                <Button
                  testID="takeout-confirm-modal-cancel"
                  flex={readOnly ? 1 : undefined}
                  style={{ minHeight: 53, width: readOnly ? undefined : 89, backgroundColor: "#ffffff", borderColor: semanticLightTokens.border }}
                  variant="bordered"
                  onPress={handleClose}
                  isDisabled={loading}
                >
                  {readOnly ? "Fechar" : "Cancelar"}
                </Button>
                {!readOnly ? (
                  <Button
                    testID="takeout-confirm-modal-confirm"
                    flex={1}
                    variant="primary"
                    style={{
                      minHeight: 53,
                      backgroundColor: semanticLightTokens.accent,
                      borderColor: semanticLightTokens.accent,
                    }}
                    onPress={handleConfirm}
                    isLoading={loading}
                    isDisabled={loading || !canConfirm}
                    accessibilityLabel="Confirmar check-in"
                  >
                    <Ionicons name="checkmark" size={19} color={semanticLightTokens.accentForeground} />
                    Registrar entrega
                  </Button>
                ) : null}
              </XStack>
            </YStack>
          </YStack>
        </YStack>
      </KeyboardAvoidingView>
    </Modal>
  );
}

function SectionTitle({ children }: { children: string }) {
  return (
    <Text color="$foreground" fontSize={14} fontWeight="800">
      {children}
    </Text>
  );
}

function StatusChip({ label, tone }: { label: string; tone: "neutral" | "accent" | "warning" | "danger" | "success" }) {
  const styles = {
    neutral: { color: semanticLightTokens.textSecondary, backgroundColor: "#f4f5f6", borderColor: "#e9ecef" },
    accent: { color: semanticLightTokens.accent, backgroundColor: "#fef3f4", borderColor: "#f2d4d9" },
    warning: { color: semanticLightTokens.warning, backgroundColor: "#fff6e6", borderColor: "#f4e5cb" },
    danger: { color: semanticLightTokens.danger, backgroundColor: "#fff0f2", borderColor: "#f2d4d9" },
    success: { color: semanticLightTokens.success, backgroundColor: "#eaf8f1", borderColor: "#cfeddf" },
  }[tone];
  return (
    <YStack borderWidth={1} style={{ flexShrink: 1, paddingHorizontal: 9, paddingVertical: 5, borderRadius: 999, backgroundColor: styles.backgroundColor, borderColor: styles.borderColor }}>
      <Text color={styles.color} fontSize={10} fontWeight="800" numberOfLines={2}>
        {label}
      </Text>
    </YStack>
  );
}

function KitCard({ label, value, hero = false, tablet = false }: { label: string; value: string; hero?: boolean; tablet?: boolean }) {
  return (
    <Card
      testID={`takeout-confirm-modal-kit-${label.toLowerCase().replaceAll(" ", "-")}`}
      flex={tablet ? 1 : undefined}
      gap="$2"
      backgroundColor="$card"
      borderColor="$border"
      style={{ flexGrow: tablet ? 1 : 0, flexBasis: tablet ? 0 : hero ? "100%" : "48%", width: tablet ? undefined : hero ? "100%" : "48%", maxWidth: tablet ? undefined : hero ? "100%" : "48%", minWidth: 0, minHeight: tablet ? 116 : hero ? 94 : 88, paddingHorizontal: 12, paddingVertical: 12, borderRadius: 11, backgroundColor: hero ? "#fff6f7" : "#ffffff", borderColor: hero ? "#f0d8dd" : "#e7eaee" }}
    >
      <Text color="$textSecondary" fontSize={11} lineHeight={14} fontWeight="700">
        {label}
      </Text>
      <Text
        selectable
        fontSize={hero ? (tablet ? 29 : 32) : 19}
        lineHeight={hero ? (tablet ? 34 : 38) : 24}
        fontWeight="800"
        color={hero ? "$accent" : "$foreground"}
        accessibilityLabel={`${label}: ${value}`}
        style={{ flexShrink: 1 }}
      >
        {value}
      </Text>
    </Card>
  );
}

function Row({ label, value, isLast = false }: { label: string; value: string; isLast?: boolean }) {
  return (
    <XStack
      gap="$3"
      borderBottomWidth={isLast ? 0 : 1}
      borderColor="$border"
      style={{ paddingHorizontal: 16, paddingVertical: 12, alignItems: "flex-start" }}
    >
      <Text color="$textSecondary" fontSize={14} flex={1}>
        {label}
      </Text>
      <Text selectable color="$foreground" fontSize={14} fontWeight="600" flex={1} style={{ textAlign: "right" }}>
        {value}
      </Text>
    </XStack>
  );
}
