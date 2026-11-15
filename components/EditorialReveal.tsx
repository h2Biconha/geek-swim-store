import type { ReactNode } from "react";
import AnimatedContent from "./AnimatedContent";

export default function EditorialReveal({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <AnimatedContent className={`gs-editorial-reveal ${className}`} distance={12} scale={0.985} duration={0.5} initialOpacity={0.9} threshold={0.08} once>{children}</AnimatedContent>;
}
