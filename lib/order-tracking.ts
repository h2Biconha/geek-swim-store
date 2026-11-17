export const CORREIOS_TRACKING_URL =
  "https://rastreamento.correios.com.br/app/index.php";
export type OrderTracking = {
  carrier: "Correios";
  code: string;
  shippedAt: string;
};
export function normalizeTrackingCode(value: unknown) {
  const code = typeof value === "string" ? value.trim().toUpperCase() : "";
  return /^[A-Z]{2}\d{9}[A-Z]{2}$/.test(code) ? code : null;
}
