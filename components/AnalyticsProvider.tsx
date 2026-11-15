"use client";
import { Suspense, useEffect, useState, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import { getSessionId, getTelemetry, track, trackEvent, type TelemetryEvent } from "@/lib/analytics";

function PageObserver() {
  const path = usePathname();
  useEffect(() => {
    if(path.startsWith("/admin"))return;
    window.scrollTo({top:0,left:0,behavior:"instant"});
    const start = performance.now();
    let depth = 0;
    let finished = false;
    function scroll() {
      const available = document.documentElement.scrollHeight - innerHeight;
      depth = Math.max(depth, available <= 0 ? 100 : Math.min(100, Math.round(scrollY / available * 100)));
    }
    function finish() {
      if (finished) return;
      finished = true;
      scroll();
      trackEvent("page_view", { path, phase: "leave", duration_ms: Math.round(performance.now() - start), scroll_depth: depth });
    }
    trackEvent("page_view", { path, phase: "enter", duration_ms: 0, scroll_depth: 0 });
    window.addEventListener("scroll", scroll, { passive: true });
    window.addEventListener("pagehide", finish);
    const visibility = () => { if (document.visibilityState === "hidden") { scroll(); trackEvent("page_view", { path, phase: "checkpoint", duration_ms: Math.round(performance.now() - start), scroll_depth: depth }); } };
    document.addEventListener("visibilitychange", visibility);
    return () => { finish(); window.removeEventListener("scroll", scroll); window.removeEventListener("pagehide", finish); document.removeEventListener("visibilitychange", visibility); };
  }, [path]);
  return null;
}
export default function AnalyticsProvider({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const [events, setEvents] = useState<TelemetryEvent[]>([]);
  useEffect(() => {
    function refresh() { const id = getSessionId(); setEvents(getTelemetry().filter(event => event.sessionId === id)); }
    function click(event: MouseEvent) {
      if(location.pathname.startsWith("/admin"))return;
      const target = event.target instanceof Element ? event.target.closest<HTMLElement>("[data-track]") : null;
      if (target) track("click_element", { element: target.dataset.track || "unknown" });
    }
    function key(event: KeyboardEvent) {
      if(location.pathname.startsWith("/admin"))return;
      if (event.ctrlKey && event.shiftKey && event.key.toLowerCase() === "d") { event.preventDefault(); refresh(); setOpen(value => !value); }
    }
    document.addEventListener("click", click);
    document.addEventListener("keydown", key);
    window.addEventListener("geek-swim:telemetry", refresh);
    return () => { document.removeEventListener("click", click); document.removeEventListener("keydown", key); window.removeEventListener("geek-swim:telemetry", refresh); };
  }, []);
  return <>{children}<Suspense fallback={null}><PageObserver/></Suspense>{open && <aside className="telemetry-monitor" aria-label="Monitor de eventos da sessão"><div><strong>GS / EVENTOS AO VIVO</strong><button onClick={() => setOpen(false)} aria-label="Fechar monitor">×</button></div><p>{events.length} eventos · sessão atual</p><ol>{[...events].reverse().map(event => <li key={event.id}><b>{event.name}</b><span>{event.timestamp.slice(11,19)} · {event.path}</span><code>{JSON.stringify(event.data)}</code></li>)}</ol></aside>}</>;
}
