import { parsePairingUrl } from "@/lib/pairing-url";

describe("parsePairingUrl", () => {
  it("extracts the desktop origin and pairing token from a QR URL", () => {
    expect(parsePairingUrl("http://192.168.0.5:5555/pair?token=short-lived-token")).toEqual({
      baseUrl: "http://192.168.0.5:5555",
      token: "short-lived-token",
    });
  });

  it("rejects QR values without a token or using an unsupported protocol", () => {
    expect(parsePairingUrl("http://192.168.0.5:5555/pair")).toBeNull();
    expect(parsePairingUrl("takeout://pair?token=abc")).toBeNull();
    expect(parsePairingUrl("http:///?token=abc")).toBeNull();
    expect(parsePairingUrl("not a url")).toBeNull();
  });
});
