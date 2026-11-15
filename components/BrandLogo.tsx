import React from "react";

export interface BrandLogoProps {
  variant?: "default" | "light" | "dark" | "monochrome-orange";
  showText?: boolean;
  size?: "sm" | "md" | "lg" | "xl";
  className?: string;
}

const sizes = {
  sm: { icon: 38, text: "text-base" },
  md: { icon: 48, text: "text-xl" },
  lg: { icon: 64, text: "text-2xl" },
  xl: { icon: 84, text: "text-4xl" },
};

export const brandColors = {
  default: { primary: "#111111", accent: "#FF4D00", text: "text-[#111111]" },
  light: { primary: "#F7F5F0", accent: "#FF4D00", text: "text-[#F7F5F0]" },
  dark: { primary: "#111111", accent: "#111111", text: "text-[#111111]" },
  // A true single-ink version for embroidery, laser and monochrome printing.
  "monochrome-orange": { primary: "#FF4D00", accent: "#FF4D00", text: "text-[#FF4D00]" },
};

/** Shared geometry keeps labels, garment illustrations and the signature aligned. */
export function BrandMarkPaths({ primary = "currentColor", accent = primary }: {
  primary?: string;
  accent?: string;
}) {
  return (
    <>
      <path d="M44 14C39.8 11.4 34.8 10 29.5 10C15.4 10 4 21.4 4 35.5C4 49.6 15.4 61 29.5 61H44V33H28V42H35V52H29.5C20.4 52 13 44.6 13 35.5C13 26.4 20.4 19 29.5 19C34.5 19 39 21.2 42 24.8L68.5 53.8C73.4 59.1 80.3 62.5 88 62.5H99.5C113.6 62.5 125 51.1 125 37C125 22.9 113.6 11.5 99.5 11.5H87.5C79.6 11.5 72.5 15.1 67.8 20.8L61.2 28.8L68 34.6L74.6 26.7C77.7 23 82.3 20.5 87.5 20.5H99.5C108.6 20.5 116 27.9 116 37C116 46.1 108.6 53.5 99.5 53.5H88.2C82.9 53.5 78 51.2 74.7 47.2L48.2 18.2C46.9 16.6 45.5 15.2 44 14Z" fill={primary} />
      <path d="M96 27H103V33.5H109.5V40.5H103V47H96V40.5H89.5V33.5H96V27Z" fill={primary} />
      <path d="M50 42.5L63.5 57.5C61.5 60.5 58 62.5 54 62.5H50V42.5Z" fill={accent} />
    </>
  );
}

export const BrandLogo: React.FC<BrandLogoProps> = ({
  variant = "default",
  showText = true,
  size = "md",
  className = "",
}) => {
  const currentSize = sizes[size];
  const currentColor = brandColors[variant];
  return (
    <div className={`brand-logo brand-logo--${size} inline-flex items-center gap-4 select-none ${className}`}>
      <svg
        width={currentSize.icon}
        height={Math.round(currentSize.icon * 0.56)}
        viewBox="0 0 132 74"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        role="img"
        aria-label={showText ? undefined : "Logotipo Geek Swim"}
        aria-hidden={showText ? true : undefined}
        className="brand-mark shrink-0"
      >
        <BrandMarkPaths primary={currentColor.primary} accent={currentColor.accent} />
      </svg>
      {showText && (
        <span className={`brand-logo-text font-extrabold tracking-[0.22em] uppercase leading-none ${currentSize.text} ${currentColor.text}`}>
          GEEK SWIM
        </span>
      )}
    </div>
  );
};

export default BrandLogo;
