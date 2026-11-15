"use client";
import RecoveryScreen from "@/components/RecoveryScreen";

export default function UnavailablePreview() {
  return <RecoveryScreen retry={() => window.location.reload()}/>;
}
