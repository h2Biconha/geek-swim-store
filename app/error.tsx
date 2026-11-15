"use client";
import RecoveryScreen from "@/components/RecoveryScreen";

export default function ErrorPage({ retry }: { error: unknown; retry: () => void }) {
  return <RecoveryScreen retry={retry}/>;
}
