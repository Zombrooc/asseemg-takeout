import { getConnectionStatusPresentation } from "@/lib/connection-status-presentation";

describe("connection status presentation", () => {
  it("shows the compact connected notice from the reference", () => {
    expect(getConnectionStatusPresentation(true, false)).toEqual({
      action: "settings",
      icon: "wifi-outline",
      title: "Desktop conectado",
      subtitle: "Dispositivo pronto para operação na rede local.",
      tone: "connected",
    });
  });

  it("keeps reconnection available through the offline chevron", () => {
    expect(getConnectionStatusPresentation(false, false)).toEqual({
      action: "retry",
      icon: "warning-outline",
      title: "Sem conexão com o desktop",
      subtitle: "Registros locais poderão aguardar sincronização.",
      tone: "offline",
    });
  });

  it("prioritizes the connecting state while reachability is being checked", () => {
    expect(getConnectionStatusPresentation(true, true)).toMatchObject({
      action: "settings",
      icon: "sync-outline",
      tone: "connecting",
    });
  });
});
