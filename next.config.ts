import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Allow an isolated output folder when OneDrive locks a previous build.
  distDir: process.env.NEXT_BUILD_DIR || ".next",
  cacheComponents: true,
  poweredByHeader: false,
  images: { qualities: [75, 90] },
  async redirects() {
    return [{source: "/ritual-unboxing", destination: "/nossa-historia", permanent: false}];
  },
  async headers() {
    const csp = ["default-src 'self'", "base-uri 'self'", "object-src 'none'", "frame-ancestors 'none'", "form-action 'self'", "img-src 'self' data: blob:", "font-src 'self'", "style-src 'self' 'unsafe-inline'", `script-src 'self' 'unsafe-inline'${process.env.NODE_ENV === "development" ? " 'unsafe-eval'" : ""}`, `connect-src 'self' https://viacep.com.br${process.env.NODE_ENV === "development" ? " ws: wss:" : ""}`].join("; ");
    return [{ source: "/:path*", headers: [
      { key: "Content-Security-Policy", value: csp },
      { key: "X-Content-Type-Options", value: "nosniff" },
      { key: "X-Frame-Options", value: "DENY" },
      { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
      { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=(), usb=()" },
      { key: "Cross-Origin-Resource-Policy", value: "same-origin" },
      ...(process.env.GEEK_SWIM_SITE_ORIGIN?.startsWith("https://") ? [{ key: "Strict-Transport-Security", value: "max-age=31536000" }] : []),
    ] }, { source: "/admin/:path*", headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow, noarchive" }] }];
  },
  serverExternalPackages: ["node:sqlite"],
  outputFileTracingExcludes: { "/*": ["./.store/**/*", "./.react-bits-backup/**/*", "./output/**/*", "./produtos/**/*"] },
  partialPrefetching: true,
  turbopack: {
    root: process.env.GEEK_SWIM_BUILD_ROOT || process.cwd(),
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
