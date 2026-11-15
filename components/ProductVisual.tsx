import { BrandMarkPaths } from "./BrandLogo";
import { useId } from "react";
import type { Product } from "@/data/products";

export default function ProductVisual({
  kind,
  hero = false,
}: {
  kind: Product["visual"];
  hero?: boolean;
}) {
  const id = useId().replace(/:/g, "");
  return (
    <svg
      className={`product-visual ${hero ? "product-visual-hero" : ""}`}
      viewBox="0 0 440 480"
      fill="none"
      aria-hidden="true"
    >
      <defs>
        <linearGradient
          id={`${id}-cloth`}
          x1="100"
          y1="100"
          x2="350"
          y2="410"
          gradientUnits="userSpaceOnUse"
        >
          <stop stopColor="#4b4b4b" />
          <stop offset=".35" stopColor="#272729" />
          <stop offset=".7" stopColor="#343436" />
          <stop offset="1" stopColor="#18181a" />
        </linearGradient>
        <linearGradient id={`${id}-metal`}>
          <stop stopColor="#55555a" />
          <stop offset=".25" stopColor="#c4c2bb" />
          <stop offset=".65" stopColor="#8b8a84" />
          <stop offset="1" stopColor="#454548" />
        </linearGradient>
        <filter
          id={`${id}-shadow`}
          x="-50%"
          y="-30%"
          width="200%"
          height="180%"
        >
          <feDropShadow dx="0" dy="22" stdDeviation="14" floodOpacity=".45" />
        </filter>
      </defs>
      <ellipse cx="220" cy="421" rx="118" ry="16" fill="#000" opacity=".25" />
      <g
        filter={`url(#${id}-shadow)`}
        fill={`url(#${id}-cloth)`}
        stroke="#57575a"
        strokeWidth=".7"
        strokeLinejoin="round"
      >
        {kind === "tee" && (
          <>
            <path d="m168 101-55 20-63 83 59 44 29-37-8 182h180l-8-182 29 37 59-44-63-83-55-20c-8 28-96 28-104 0Z" />
            <path
              d="M168 101c6 40 98 40 104 0l-12-7c-8 22-72 22-80 0Z"
              fill="#161618"
            />
            <path d="m139 212 12-67m151 67-12-67M137 382h166" opacity=".6" />
            <g transform="translate(247 175) scale(.21)" stroke="none"><BrandMarkPaths primary="#aaa79f"/></g>
          </>
        )}
        {kind === "overshirt" && (
          <>
            <path d="m170 92-54 24-39 99-25 151 52 13 41-139-6 158h162l-6-158 41 139 52-13-25-151-39-99-54-24Z" />
            <path d="m170 92 50 31 50-31-17-14h-66Z" fill="#18181b" />
            <path d="m170 92 16 59 34-28-33-45Zm100 0-16 59-34-28 33-45Z" />
            <path d="M216 126v272h10V126M151 184h49v60h-49Zm89 0h49v60h-49Z" />
            <path d="m151 184 24 15 25-15m40 0 24 15 25-15M82 346l29 8m218 0 29-8M147 386h146" />
            {[165, 210, 255, 300, 345, 382].map((y) => (
              <circle
                key={y}
                cx="221"
                cy={y}
                r="2.3"
                fill="#858588"
                stroke="none"
              />
            ))}
            <g transform="translate(248 208) scale(.21)" stroke="none"><BrandMarkPaths primary="#aaa79f"/></g>
          </>
        )}
        {kind === "trousers" && (
          <>
            <path d="M152 87h136l14 110-18 211h-61l-5-171-8 171h-60l-12-211Z" />
            <path d="M152 87h136v24H152Zm63 24v100l12-14v-86M156 124l-15 47m143-47 15 47M179 123l-3 271m82-271-7 271M151 396h59m15 0h60" />
            <circle cx="224" cy="100" r="3" fill="#7f7f80" />
          </>
        )}
        {kind === "cap" && (
          <>
            <path d="M109 288c-4-83 32-139 110-145 80 3 116 62 114 137l-74 32Z" />
            <path d="M115 278c71-24 150-14 207 9 59 22 57 47 1 53-68 9-133-13-208-38Z" />
            <path d="M219 143c-26 36-40 82-39 123m39-123c32 28 55 71 58 129M119 289c58-13 119-9 166 7" />
            <g transform="translate(207 209) scale(.33)" stroke="none"><BrandMarkPaths primary="#aaa79f"/></g>
            <ellipse cx="219" cy="143" rx="8" ry="4" />
          </>
        )}
        {kind === "bottle" && (
          <>
            <path d="M180 121h80v29c0 10 22 18 22 41v190c0 28-124 28-124 0V191c0-23 22-31 22-41Z" />
            <rect x="178" y="88" width="84" height="42" rx="8" fill="#202023" />
            <path d="M185 97h70m-84 95v179" opacity=".5" />
            <g transform="translate(197 237) scale(.34)" stroke="none"><BrandMarkPaths primary="#aaa79f"/></g>
            <path d="M200 291h40" stroke="#FF4D00" strokeWidth="2" />
          </>
        )}
        {kind === "tote" && (
          <>
            <path d="M112 181h216l16 211-17 15H112l-17-15Z" />
            <path
              d="M157 221V131c0-75 126-75 126 0v90h-17v-90c0-51-92-51-92 0v90Z"
              fill="#2a2a2c"
            />
            <path d="m112 181 8 209h207l1-209M105 394l15-15m207 0 11 15" />
            <g transform="translate(194 277) scale(.4)" stroke="none"><BrandMarkPaths primary="#aaa79f"/></g>
            <path d="M192 334h56" stroke="#FF4D00" strokeWidth="2" />
          </>
        )}
      </g>
    </svg>
  );
}
