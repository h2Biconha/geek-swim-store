"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import SpotlightCard from "./SpotlightCard";

gsap.registerPlugin(ScrollTrigger);

export default function CampaignArtwork({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const root = ref.current;
    if (!root) return;
    const media = gsap.matchMedia();
    media.add("(min-width: 960px) and (prefers-reduced-motion: no-preference) and (hover: hover)", () => {
      gsap.to(root.querySelector(".gs-orbit"), {
        y: -28, ease: "none",
        scrollTrigger: { trigger: root, start: "top top", end: "bottom top", scrub: 0.45 },
      });
    });
    return () => media.revert();
  }, []);

  return <div ref={ref} className="gs-campaign-artwork">
    <SpotlightCard className="gs-hero-art" theme="light" spotlightColor="#ff4d00"
      intensity={0.35} spotlightSize={340} borderGlow={0} proximity={0} flare={false}>
      {children}
    </SpotlightCard>
  </div>;
}
