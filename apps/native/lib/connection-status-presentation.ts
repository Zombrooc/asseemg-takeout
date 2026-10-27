export type ConnectionStatusPresentation = {
  action: "settings" | "retry";
  icon: "wifi-outline" | "sync-outline" | "warning-outline";
  subtitle: string;
  title: string;
  tone: "connected" | "connecting" | "offline";
};

export function getConnectionStatusPresentation(
  isReachable: boolean,
  isConnecting: boolean,
): ConnectionStatusPresentation {
  if (isConnecting) {
    return {
      action: "settings",
      icon: "sync-outline",
      title: "Conectando ao desktop",
      subtitle: "Verificando a conexão na rede local.",
      tone: "connecting",
    };
  }

  if (isReachable) {
    return {
      action: "settings",
      icon: "wifi-outline",
      title: "Desktop conectado",
      subtitle: "Dispositivo pronto para operação na rede local.",
      tone: "connected",
    };
  }

  return {
    action: "retry",
    icon: "warning-outline",
    title: "Sem conexão com o desktop",
    subtitle: "Registros locais poderão aguardar sincronização.",
    tone: "offline",
  };
}
