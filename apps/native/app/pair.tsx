import Ionicons from "@expo/vector-icons/Ionicons";
import { CameraView, useCameraPermissions } from "expo-camera";
import Constants from "expo-constants";
import { useRouter } from "expo-router";
import { useCallback, useRef, useState } from "react";
import { Platform, StyleSheet, Text, View, useWindowDimensions } from "react-native";

import { Button, Input, ScreenContainer } from "@/components/ui";
import { Pressable } from "@/lib/primitives";
import { useTakeoutConnection } from "@/contexts/takeout-connection-context";
import { parsePairingUrl } from "@/lib/pairing-url";
import { semanticLightTokens as token } from "@/theme/tokens";

type Method = "qr" | "manual";
type Stage = "setup" | "connecting" | "success";

function deviceId() {
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    return (c === "x" ? r : (r & 0x3) | 0x8).toString(16);
  });
}

function BrandHeader({ paired }: { paired: boolean }) {
  return <View style={s.header}><View style={s.brand}><View style={s.mark}><Text style={s.markText}>t.</Text></View><View><Text style={s.brandName}>the<Text style={s.accent}>vent</Text></Text><Text style={s.caption}>TAKEOUT</Text></View></View><View style={[s.pill, paired ? s.pillOk : s.pillWait]}><View style={[s.dot, { backgroundColor: paired ? token.success : token.warning }]} /><Text style={[s.pillText, { color: paired ? "#17754e" : "#9d6914" }]}>{paired ? "Pareado" : "Não pareado"}</Text></View></View>;
}

export default function PairScreen() {
  const { defaultBaseUrl, setConnection } = useTakeoutConnection();
  const router = useRouter();
  const { width } = useWindowDimensions();
  const [baseUrl, setBaseUrl] = useState(defaultBaseUrl);
  const [pairingToken, setPairingToken] = useState("");
  const [operatorAlias, setOperatorAlias] = useState("");
  const [method, setMethod] = useState<Method>("qr");
  const [stage, setStage] = useState<Stage>("setup");
  const [pairedDesktop, setPairedDesktop] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [scanner, setScanner] = useState(false);
  const [permission, requestPermission] = useCameraPermissions();
  const inFlight = useRef(false);
  const abortRef = useRef<AbortController | null>(null);

  const pair = useCallback(async (url: string, pairToken: string) => {
    if (inFlight.current) return;
    const base = url.trim().replace(/\/$/, "");
    const shortToken = pairToken.trim();
    const alias = operatorAlias.trim();
    if (!base || !shortToken || !alias) {
      setError("Informe o nome do operador, o endereço e o token para continuar.");
      return;
    }
    inFlight.current = true;
    const abortController = new AbortController();
    abortRef.current = abortController;
    setLoading(true);
    setError(null);
    setStage("connecting");
    const id = deviceId();
    console.info("[pair.mobile] start", { platform: Platform.OS, appVersion: Constants.expoConfig?.version ?? "unknown", deviceId: id, baseUrl: base });
    try {
      const response = await fetch(`${base}/pair`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ device_id: id, pairing_token: shortToken, operator_alias: alias }), signal: abortController.signal });
      const raw = await response.text();
      let data: { access_token?: string; error?: string; code?: string } = {};
      try { data = raw ? (JSON.parse(raw) as typeof data) : {}; } catch { /* response is handled below */ }
      if (!response.ok) {
        if (response.status === 401 && data.code === "PAIRING_TOKEN_EXPIRED") setError("O código de pareamento expirou. Gere um novo QR Code no desktop e tente novamente.");
        else if (response.status === 401 && data.code === "PAIRING_TOKEN_INVALID") setError("O código de pareamento não é válido. Gere um novo QR Code no desktop.");
        else if (response.status === 400 && data.code === "OPERATOR_ALIAS_REQUIRED") setError("Informe o nome do operador para concluir o pareamento.");
        else setError(data.error ?? `Não foi possível conectar ao desktop (erro ${response.status}).`);
        setStage("setup");
        return;
      }
      if (!data.access_token) {
        setError("O desktop enviou uma resposta inválida. Tente novamente.");
        setStage("setup");
        return;
      }
      await setConnection(base, data.access_token, id);
      setPairedDesktop(base);
      setStage("success");
    } catch (caught) {
      console.info("[pair.mobile] failed", { error: caught instanceof Error ? caught.message : String(caught) });
      if (!(caught instanceof Error && caught.name === "AbortError")) {
        setError("Não foi possível alcançar o desktop. Confira a rede Wi-Fi e tente novamente.");
        setStage("setup");
      }
    } finally {
      inFlight.current = false;
      if (abortRef.current === abortController) abortRef.current = null;
      setLoading(false);
    }
  }, [operatorAlias, setConnection]);

  const scan = () => {
    if (!operatorAlias.trim()) { setError("Informe o nome do operador antes de ler o QR Code."); return; }
    setError(null);
    setScanner(true);
  };
  const barcode = useCallback(({ data }: { data: string }) => {
    if (inFlight.current || loading) return;
    const parsed = parsePairingUrl(data);
    if (!parsed) { setError("QR Code inválido. Escaneie o código exibido no desktop."); return; }
    setScanner(false);
    setBaseUrl(parsed.baseUrl);
    setPairingToken(parsed.token);
    void pair(parsed.baseUrl, parsed.token);
  }, [loading, pair]);

  if (scanner) {
    if (!permission) return <ScreenContainer mode="static"><View style={s.center}><Text style={s.muted}>Verificando acesso à câmera…</Text></View></ScreenContainer>;
    if (!permission.granted) return <ScreenContainer mode="static"><View style={s.center}><IconBox icon="camera-outline" /><Text style={s.stateTitle}>Permita o acesso à câmera</Text><Text style={s.stateDescription}>Precisamos dela para ler o QR Code exibido no desktop.</Text><Button testID="pair-camera-permission" onPress={requestPermission} style={s.full}>Permitir câmera</Button><Button testID="pair-scanner-cancel" variant="secondary" onPress={() => setScanner(false)} style={s.full}>Voltar</Button></View></ScreenContainer>;
    return <View style={s.camera}><CameraView style={StyleSheet.absoluteFill} facing="back" barcodeScannerSettings={{ barcodeTypes: ["qr"] }} onBarcodeScanned={barcode} /><View style={s.cameraOverlay}><View style={s.finder}><View style={s.scanLine} /></View><Text style={s.cameraTitle}>Aponte para o computador</Text><Text style={s.cameraCopy}>Posicione o QR Code dentro da moldura.</Text><Button testID="pair-scanner-cancel" variant="secondary" onPress={() => setScanner(false)} style={s.full}>Cancelar</Button></View></View>;
  }

  return <ScreenContainer mode="scroll" scrollViewProps={{ contentContainerStyle: s.scroll }}><BrandHeader paired={stage === "success"} /><View style={[s.content, width >= 700 && s.contentWide]}>{stage === "setup" ? <Setup method={method} setMethod={setMethod} operatorAlias={operatorAlias} setOperatorAlias={setOperatorAlias} baseUrl={baseUrl} setBaseUrl={setBaseUrl} pairingToken={pairingToken} setPairingToken={setPairingToken} error={error} loading={loading} onScan={scan} onSubmit={() => void pair(baseUrl, pairingToken)} /> : null}{stage === "connecting" ? <Connecting onCancel={() => { abortRef.current?.abort(); setError(null); setStage("setup"); }} /> : null}{stage === "success" ? <Success alias={operatorAlias.trim()} desktop={pairedDesktop} onOpen={() => router.replace("/(drawer)")} onRestart={() => { setStage("setup"); setError(null); setPairingToken(""); }} /> : null}</View></ScreenContainer>;
}

function Setup(p: { method: Method; setMethod: (value: Method) => void; operatorAlias: string; setOperatorAlias: (value: string) => void; baseUrl: string; setBaseUrl: (value: string) => void; pairingToken: string; setPairingToken: (value: string) => void; error: string | null; loading: boolean; onScan: () => void; onSubmit: () => void }) {
  return <><View style={s.intro}><Text style={s.kicker}>CONFIGURAÇÃO DO DISPOSITIVO</Text><Text style={s.title}>Conectar ao desktop</Text><Text style={s.subtitle}>Vincule este celular ao computador responsável pela retirada de kits para começar a operação.</Text></View><View style={s.network}><View style={s.networkIcon}><Ionicons name="wifi-outline" size={21} color={token.accent} /></View><View style={{ flex: 1 }}><Text style={s.networkTitle}>Conexão pela rede local</Text><Text style={s.networkCopy}>O celular e o computador devem estar conectados à mesma rede Wi-Fi.</Text></View><View style={s.waitBadge}><Text style={s.waitText}>Aguardando vínculo</Text></View></View><View style={s.box}><Section index="1" title="Identificação do operador" /><Field label="Seu nome ou identificação do posto"><Input testID="pair-operator-input" placeholder="Ex.: Posto 1 · Ana" value={p.operatorAlias} onChangeText={p.setOperatorAlias} autoCorrect={false} style={s.input} /></Field><Text style={s.helper}>Essa identificação será associada às atividades do dispositivo.</Text><View style={s.divider} /><Section index="2" title="Método de conexão" /><View style={s.methods}><Method active={p.method === "qr"} icon="scan-outline" title="QR Code" detail="Mais rápido" onPress={() => { p.setMethod("qr"); }} testID="pair-method-qr" /><Method active={p.method === "manual"} icon="create-outline" title="Manual" detail="URL e token" onPress={() => { p.setMethod("manual"); }} testID="pair-method-manual" /></View>{p.method === "qr" ? <View style={s.qr}><View style={s.qrIcon}><Ionicons name="scan-outline" size={34} color={token.accent} /></View><View style={{ flex: 1 }}><Text style={s.qrTitle}>Escaneie o QR Code do desktop</Text><Text style={s.qrCopy}>No computador, abra Pareamento e mostre o código na tela.</Text></View></View> : <View style={s.manual}><Field label="Endereço do desktop"><Input testID="pair-url-input" placeholder="http://192.168.1.10:5555" value={p.baseUrl} onChangeText={p.setBaseUrl} autoCapitalize="none" autoCorrect={false} keyboardType="url" style={s.input} /></Field><Field label="Token de pareamento"><Input testID="pair-token-input" placeholder="Cole o token exibido no computador" value={p.pairingToken} onChangeText={p.setPairingToken} autoCapitalize="characters" autoCorrect={false} style={s.input} /><Text style={s.helper}>O token é temporário. Gere um novo caso esteja expirado.</Text></Field></View>}{p.error ? <View style={s.error}><Ionicons name="warning-outline" size={18} color={token.danger} /><Text selectable style={s.errorText}>{p.error}</Text></View> : null}<Button testID={p.method === "qr" ? "pair-scan-button" : "pair-submit-button"} onPress={p.method === "qr" ? p.onScan : p.onSubmit} isLoading={p.loading} isDisabled={p.loading} style={s.action}>{p.method === "qr" ? "Ler QR Code" : "Conectar ao desktop"}</Button></View><Help /><Text style={s.footer}>O pareamento funciona apenas em uma rede local confiável.</Text></>;
}

function Field({ label, children }: { label: string; children: React.ReactNode }) { return <View><Text style={s.label}>{label}</Text>{children}</View>; }
function Section({ index, title }: { index: string; title: string }) { return <View style={s.section}><View style={s.index}><Text style={s.indexText}>{index}</Text></View><Text style={s.sectionText}>{title}</Text></View>; }
function Method({ active, icon, title, detail, onPress, testID }: { active: boolean; icon: keyof typeof Ionicons.glyphMap; title: string; detail: string; onPress: () => void; testID: string }) { return <Pressable testID={testID} onPress={onPress} accessibilityRole="button" accessibilityState={{ selected: active }} style={({ pressed }) => [s.method, active && s.methodActive, pressed && s.pressed]}><Ionicons name={icon} size={22} color={active ? token.accent : token.textTertiary} /><View><Text style={s.methodTitle}>{title}</Text><Text style={s.methodDetail}>{detail}</Text></View></Pressable>; }

function Help() { const [open, setOpen] = useState(false); const tips = ["Abra o Thevent Takeout no computador.", "Confirme que o servidor local está ativo.", "Acesse a seção de pareamento do desktop.", "Escaneie o QR Code ou copie o endereço e token."]; return <View style={s.help}><Pressable testID="pair-help-toggle" onPress={() => setOpen(!open)} style={s.helpHead}><Ionicons name="information-circle-outline" size={19} color={token.textSecondary} /><Text style={s.helpTitle}>Como encontrar o QR Code e o token?</Text><Ionicons name={open ? "chevron-up" : "chevron-forward"} size={18} color={token.textSecondary} /></Pressable>{open ? <View style={s.helpBody}>{tips.map((tip, i) => <View key={tip} style={s.helpRow}><Text style={s.helpNumber}>{i + 1}.</Text><Text style={s.helpCopy}>{tip}</Text></View>)}</View> : null}</View>; }
function IconBox({ icon }: { icon: keyof typeof Ionicons.glyphMap }) { return <View style={s.iconBox}><Ionicons name={icon} size={39} color={token.accent} /></View>; }
function Connecting({ onCancel }: { onCancel: () => void }) { return <View style={s.state}><IconBox icon="sync-outline" /><Text style={s.kicker}>ESTABELECENDO CONEXÃO</Text><Text style={s.stateTitle}>Conectando ao desktop</Text><Text style={s.stateDescription}>Verificando o token e vinculando este dispositivo ao computador.</Text><View style={s.track}><View style={s.trackFill} /></View><Text style={s.progress}>Pareamento em andamento</Text><View style={s.steps}><Step icon="checkmark-circle-outline" text="Dados do operador conferidos" /><Step icon="time-outline" text="Autorização do desktop pendente" /><Step icon="lock-closed-outline" text="Salvamento das credenciais após a resposta" /></View><Button testID="pair-connecting-cancel" variant="secondary" onPress={onCancel} style={s.full}>Cancelar</Button></View>; }
function Step({ icon, text }: { icon: keyof typeof Ionicons.glyphMap; text: string }) { return <View style={s.step}><Ionicons name={icon} size={18} color={token.success} /><Text style={s.stepText}>{text}</Text></View>; }
function Success({ alias, desktop, onOpen, onRestart }: { alias: string; desktop: string; onOpen: () => void; onRestart: () => void }) { return <View style={s.state}><View style={[s.iconBox, s.successBox]}><Ionicons name="checkmark" size={43} color={token.success} /></View><Text style={[s.kicker, { color: token.success }]}>PAREAMENTO CONCLUÍDO</Text><Text style={s.stateTitle}>Dispositivo conectado!</Text><Text style={s.stateDescription}>O Takeout está vinculado ao computador de operação. Você já pode acessar os eventos disponíveis.</Text><View style={s.desktop}><Ionicons name="wifi-outline" size={24} color={token.success} /><View style={{ flex: 1 }}><Text style={s.desktopTitle}>Desktop de atendimento</Text><Text selectable numberOfLines={1} style={s.desktopCopy}>{desktop} · {alias}</Text></View><View style={s.okBadge}><Text style={s.okText}>Conectado</Text></View></View><Button testID="pair-open-events" onPress={onOpen} style={s.full}>Abrir eventos</Button><Button testID="pair-restart" variant="secondary" onPress={onRestart} style={s.full}>Refazer pareamento</Button></View>; }

const s = StyleSheet.create({
  scroll: { flexGrow: 1, backgroundColor: token.card }, header: { minHeight: 70, paddingHorizontal: 20, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: token.border, flexDirection: "row", alignItems: "center", justifyContent: "space-between" }, brand: { flexDirection: "row", alignItems: "center", gap: 10 }, mark: { width: 36, height: 36, borderRadius: 10, backgroundColor: token.accent, alignItems: "center", justifyContent: "center" }, markText: { color: token.accentForeground, fontSize: 20, fontWeight: "800", letterSpacing: -1 }, brandName: { color: token.foreground, fontSize: 21, lineHeight: 22, fontWeight: "800", letterSpacing: -1.1 }, accent: { color: token.accent }, caption: { color: token.textTertiary, fontSize: 9, fontWeight: "800", letterSpacing: 1.2, marginTop: 3 }, pill: { minHeight: 35, paddingHorizontal: 10, borderWidth: 1, borderRadius: 999, flexDirection: "row", alignItems: "center", gap: 6 }, pillWait: { backgroundColor: "#fff7e9", borderColor: "#f0dfb9" }, pillOk: { backgroundColor: "#f0fbf5", borderColor: "#c6e8d6" }, dot: { width: 7, height: 7, borderRadius: 99 }, pillText: { fontSize: 10, fontWeight: "800" }, content: { width: "100%", alignSelf: "center", paddingHorizontal: 20, paddingTop: 30, paddingBottom: 42 }, contentWide: { maxWidth: 620 }, intro: { marginBottom: 23 }, kicker: { color: token.accent, fontSize: 11, fontWeight: "800", letterSpacing: 0.8 }, title: { color: token.foreground, fontSize: 29, lineHeight: 34, fontWeight: "800", letterSpacing: -1.25, marginTop: 8 }, subtitle: { color: token.textSecondary, fontSize: 13, lineHeight: 20, marginTop: 11 }, network: { flexDirection: "row", gap: 12, padding: 14, marginBottom: 21, borderWidth: 1, borderColor: "#e8ebee", borderRadius: 13, backgroundColor: "#fafbfc" }, networkIcon: { width: 37, height: 37, borderRadius: 11, alignItems: "center", justifyContent: "center", backgroundColor: "#fef0f1" }, networkTitle: { color: token.foreground, fontSize: 12, fontWeight: "800" }, networkCopy: { color: token.textSecondary, fontSize: 11, lineHeight: 16, marginTop: 4 }, waitBadge: { alignSelf: "flex-start", borderWidth: 1, borderColor: "#e7eaee", borderRadius: 999, paddingHorizontal: 8, paddingVertical: 6, backgroundColor: token.card }, waitText: { color: token.textTertiary, fontSize: 10, fontWeight: "700" }, box: { padding: 17, borderWidth: 1, borderColor: "#e7eaee", borderRadius: 15 }, section: { flexDirection: "row", alignItems: "center", gap: 9, marginBottom: 13 }, index: { width: 25, height: 25, borderRadius: 8, alignItems: "center", justifyContent: "center", backgroundColor: "#f5f6f7", borderWidth: 1, borderColor: "#e9ecef" }, indexText: { color: token.textTertiary, fontSize: 11, fontWeight: "800" }, sectionText: { color: token.foreground, fontSize: 14, fontWeight: "800" }, label: { color: token.foreground, fontSize: 12, fontWeight: "700", marginBottom: 7 }, input: { minHeight: 49, borderRadius: 10, fontSize: 13 }, helper: { color: token.textTertiary, fontSize: 11, lineHeight: 16, marginTop: 8 }, divider: { height: 1, backgroundColor: "#e7eaee", marginVertical: 21 }, methods: { flexDirection: "row", gap: 9, marginBottom: 17 }, method: { flex: 1, minHeight: 58, paddingHorizontal: 12, gap: 10, borderWidth: 1, borderColor: token.border, borderRadius: 10, flexDirection: "row", alignItems: "center" }, methodActive: { borderColor: "#dc8d97", backgroundColor: "#fff8f9" }, methodTitle: { color: token.foreground, fontSize: 12, fontWeight: "800" }, methodDetail: { color: token.textTertiary, fontSize: 10, marginTop: 3 }, qr: { flexDirection: "row", alignItems: "center", gap: 14, padding: 14, marginBottom: 15, borderWidth: 1, borderStyle: "dashed", borderColor: "#d9dee4", borderRadius: 11, backgroundColor: "#f9fafb" }, qrIcon: { width: 76, height: 76, borderRadius: 12, borderWidth: 1, borderColor: "#e5e8eb", alignItems: "center", justifyContent: "center", backgroundColor: token.card }, qrTitle: { color: token.foreground, fontSize: 12, lineHeight: 17, fontWeight: "800" }, qrCopy: { color: token.textSecondary, fontSize: 11, lineHeight: 16, marginTop: 5 }, manual: { gap: 14, marginBottom: 18 }, error: { flexDirection: "row", gap: 8, padding: 12, marginBottom: 14, borderRadius: 9, borderWidth: 1, borderColor: "#f1cbd2", backgroundColor: "#fff5f6" }, errorText: { flex: 1, color: token.danger, fontSize: 11, fontWeight: "600", lineHeight: 17 }, action: { width: "100%", minHeight: 51, backgroundColor: token.accent, borderColor: token.accent }, help: { marginTop: 17, borderWidth: 1, borderColor: "#e7eaee", borderRadius: 12 }, helpHead: { minHeight: 50, paddingHorizontal: 14, gap: 9, flexDirection: "row", alignItems: "center" }, helpTitle: { flex: 1, color: token.foreground, fontSize: 12, fontWeight: "700" }, helpBody: { gap: 8, padding: 14, borderTopWidth: 1, borderTopColor: "#e7eaee" }, helpRow: { flexDirection: "row", gap: 7 }, helpNumber: { color: token.textSecondary, fontSize: 11, fontWeight: "700" }, helpCopy: { flex: 1, color: token.textSecondary, fontSize: 11, lineHeight: 16 }, footer: { color: token.textTertiary, fontSize: 10, lineHeight: 16, textAlign: "center", marginTop: 16 }, center: { flex: 1, padding: 24, alignItems: "center", justifyContent: "center" }, muted: { color: token.textSecondary, fontSize: 13 }, state: { flex: 1, minHeight: 500, paddingVertical: 24, alignItems: "center", justifyContent: "center" }, iconBox: { width: 74, height: 74, borderRadius: 20, alignItems: "center", justifyContent: "center", backgroundColor: "#fff2f4", marginBottom: 21 }, successBox: { backgroundColor: "#eaf8f1" }, stateTitle: { color: token.foreground, textAlign: "center", fontSize: 25, lineHeight: 30, fontWeight: "800", letterSpacing: -1.1, marginTop: 9 }, stateDescription: { maxWidth: 350, color: token.textSecondary, fontSize: 13, lineHeight: 20, textAlign: "center", marginTop: 11 }, track: { width: "100%", maxWidth: 280, height: 5, overflow: "hidden", borderRadius: 999, backgroundColor: "#f2e5e7", marginTop: 24 }, trackFill: { width: "42%", height: "100%", borderRadius: 999, backgroundColor: token.accent }, progress: { color: token.textSecondary, fontSize: 11, marginTop: 14 }, steps: { width: "100%", maxWidth: 310, gap: 13, marginTop: 25 }, step: { flexDirection: "row", alignItems: "center", gap: 11 }, stepText: { color: token.textSecondary, fontSize: 12, fontWeight: "600" }, desktop: { width: "100%", maxWidth: 350, flexDirection: "row", alignItems: "center", gap: 11, padding: 14, marginTop: 25, marginBottom: 11, borderWidth: 1, borderColor: "#dcebe3", borderRadius: 11, backgroundColor: "#f6fcf8" }, desktopTitle: { color: token.foreground, fontSize: 12, fontWeight: "800" }, desktopCopy: { color: token.textSecondary, fontSize: 10, marginTop: 4 }, okBadge: { paddingHorizontal: 8, paddingVertical: 6, borderWidth: 1, borderColor: "#c6e8d6", borderRadius: 999, backgroundColor: "#eaf8f1" }, okText: { color: "#17754e", fontSize: 10, fontWeight: "800" }, full: { width: "100%", maxWidth: 350, marginTop: 10 }, camera: { flex: 1, backgroundColor: "#17212c" }, cameraOverlay: { flex: 1, alignItems: "center", justifyContent: "center", paddingHorizontal: 24, backgroundColor: "rgba(0,0,0,0.42)" }, finder: { width: 210, height: 210, borderWidth: 3, borderColor: token.accentForeground, borderRadius: 24, justifyContent: "center", overflow: "hidden" }, scanLine: { height: 2, backgroundColor: "#f76c7b" }, cameraTitle: { color: token.accentForeground, fontSize: 20, fontWeight: "800", marginTop: 28 }, cameraCopy: { color: token.accentForeground, fontSize: 13, marginTop: 8 }, pressed: { opacity: 0.76 },
});
