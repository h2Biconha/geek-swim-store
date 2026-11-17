export type AnalyticsEventName =
  | "page_view"
  | "click_element"
  | "view_product"
  | "select_gift_profile"
  | "add_to_cart"
  | "add_gift_note"
  | "begin_checkout"
  | "popup_interaction"
  | "support_ticket_opened"
  | "view_gallery_photo"
  | "calculate_shipping"
  | "cart_reminder_shown"
  | "cross_sell_add"
  | "user_registered"
  | "assistant_question";
export type TelemetryEvent = {
  id: string;
  sessionId: string;
  name: AnalyticsEventName;
  timestamp: string;
  path: string;
  userId: string | null;
  referrer: string;
  metadata: Record<string, string | number | boolean>;
  data: Record<string, string | number | boolean>;
};
export const TELEMETRY_KEY = "geek_swim_telemetry_log";
const SESSION_KEY = "geek_swim_session";
let memory: TelemetryEvent[] = [];
let session = "";
export function getSessionId() {
  if (typeof window === "undefined") return "";
  if (!session) {
    try {
      session = sessionStorage.getItem(SESSION_KEY) || crypto.randomUUID();
      sessionStorage.setItem(SESSION_KEY, session);
    } catch {
      session = crypto.randomUUID();
    }
  }
  return session;
}
export function getTelemetry(): TelemetryEvent[] {
  if (typeof window === "undefined") return [];
  try {
    const stored: unknown = JSON.parse(
      localStorage.getItem(TELEMETRY_KEY) || "[]",
    );
    return Array.isArray(stored)
      ? stored
          .filter(
            (event): event is TelemetryEvent =>
              !!event &&
              typeof event === "object" &&
              typeof event.name === "string" &&
              typeof event.sessionId === "string" &&
              typeof event.timestamp === "string" &&
              typeof event.path === "string" &&
              typeof event.id === "string" &&
              !!event.data &&
              typeof event.data === "object",
          )
          .slice(-1000)
      : memory;
  } catch {
    return memory;
  }
}
export function trackEvent(
  name: AnalyticsEventName,
  data: Record<string, string | number | boolean> = {},
) {
  if (typeof window === "undefined") return;
  try {
    if (localStorage.getItem("geek_swim_analytics_optout") === "true") return;
  } catch {}
  // Never capture form values, customer identity, contact details or gift-note contents.
  const allowed = new Set([
    "phase",
    "duration_ms",
    "scroll_depth",
    "element",
    "product_id",
    "collection",
    "size",
    "quantity",
    "profile",
    "has_note",
    "note_length",
    "item_count",
    "intent",
    "popup",
    "action",
    "topic",
    "source",
    "fit",
    "path",
    "status",
    "region",
    "photo",
  ]);
  const safe = Object.fromEntries(
    Object.entries(data).filter(([key]) => allowed.has(key)),
  );
  const userId = null;
  let referrer = "";
  try {
    referrer = document.referrer ? new URL(document.referrer).origin : "";
  } catch {}
  const event: TelemetryEvent = {
    id: crypto.randomUUID(),
    sessionId: getSessionId(),
    name,
    timestamp: new Date().toISOString(),
    path:
      typeof safe.path === "string"
        ? safe.path.split(/[?#]/)[0]
        : location.pathname,
    userId,
    referrer,
    metadata: safe,
    data: safe,
  };
  memory = [...getTelemetry(), event].slice(-1000);
  try {
    localStorage.setItem(TELEMETRY_KEY, JSON.stringify(memory));
  } catch {}
  window.dispatchEvent(
    new CustomEvent("geek-swim:telemetry", { detail: event }),
  );
  if (name === "view_product" && typeof safe.product_id === "string") {
    void fetch("/api/analytics/product-view", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ productId: safe.product_id }),
      keepalive: true,
    }).catch(() => {});
  }
  void fetch("/api/analytics/events", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      name: event.name,
      path: event.path,
      data: event.data,
    }),
    keepalive: true,
  }).catch(() => {});
}

export const track = trackEvent;
