export const siteUrl = new URL(
  process.env.GEEK_SWIM_SITE_ORIGIN || "https://geekswim-store.netlify.app",
);

export function absoluteUrl(path: string) {
  return new URL(path, siteUrl).href;
}
