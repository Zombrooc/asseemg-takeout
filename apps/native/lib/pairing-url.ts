export type PairingCredentials = {
  baseUrl: string;
  token: string;
};

/** Extracts the LAN origin and short-lived token encoded by the desktop QR code. */
export function parsePairingUrl(value: string): PairingCredentials | null {
  try {
    const url = new URL(value.trim());
    const token = url.searchParams.get("token");
    if (!token || !url.host || !/^https?:$/.test(url.protocol)) return null;

    return { baseUrl: `${url.protocol}//${url.host}`, token };
  } catch {
    return null;
  }
}
