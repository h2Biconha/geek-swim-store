"use client";
import RecoveryScreen from "@/components/RecoveryScreen";

export default function GlobalError({ retry }: { error: unknown; retry: () => void }) {
  return <html lang="pt-BR"><head><title>Uma pausa — GEEK SWIM</title><meta name="robots" content="noindex, nofollow"/><meta name="viewport" content="width=device-width, initial-scale=1"/></head><body style={{ margin: 0 }}><RecoveryScreen retry={retry}/></body></html>;
}
