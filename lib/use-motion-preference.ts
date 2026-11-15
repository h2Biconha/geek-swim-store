"use client";

import { useSyncExternalStore } from "react";

const query = "(prefers-reduced-motion: no-preference)";
function subscribe(onChange: () => void) {
  const media = window.matchMedia(query);
  media.addEventListener("change", onChange);
  return () => media.removeEventListener("change", onChange);
}

// Visible, static server output; react immediately to preference changes.
export function useMotionEnabled() {
  return useSyncExternalStore(subscribe, () => window.matchMedia(query).matches, () => false);
}
