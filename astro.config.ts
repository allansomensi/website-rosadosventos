import sitemap, { ChangeFreqEnum } from "@astrojs/sitemap";
import tailwindcss from "@tailwindcss/vite";
import { defineConfig, fontProviders } from "astro/config";

export const SITE_URL = "https://bandarosadosventos.com.br";

/** Prioridade e frequência de cada página no sitemap */
const SITEMAP: Record<string, { priority: number; changefreq: ChangeFreqEnum }> = {
  [SITE_URL]: { priority: 1, changefreq: ChangeFreqEnum.WEEKLY },
  [`${SITE_URL}/loja`]: { priority: 0.8, changefreq: ChangeFreqEnum.WEEKLY },
  [`${SITE_URL}/contratante`]: { priority: 0.7, changefreq: ChangeFreqEnum.MONTHLY },
};

export default defineConfig({
  site: SITE_URL,
  trailingSlash: "never",
  build: { format: "file" },

  prefetch: { prefetchAll: true, defaultStrategy: "viewport" },

  integrations: [
    sitemap({
      filter: (page) => page !== `${SITE_URL}/404`,
      serialize: (item) => {
        const url = item.url.replace(/\/$/, "");
        return { ...item, url, ...SITEMAP[url], lastmod: new Date().toISOString() };
      },
    }),
  ],

  // Nenhum bloco de código no site: o Shiki (incompatível com a CSP) fica desligado
  markdown: { syntaxHighlight: false },

  fonts: [
    {
      provider: fontProviders.google(),
      name: "Big Shoulders",
      cssVariable: "--font-big-shoulders",
      weights: ["100 900"],
      styles: ["normal"],
      subsets: ["latin"],
      fallbacks: ["Impact", "sans-serif"],
    },
    {
      provider: fontProviders.google(),
      name: "Archivo",
      cssVariable: "--font-archivo",
      weights: ["100 900"],
      styles: ["normal"],
      subsets: ["latin"],
      fallbacks: ["Helvetica Neue", "Arial", "sans-serif"],
    },
    {
      provider: fontProviders.google(),
      name: "Space Mono",
      cssVariable: "--font-space-mono",
      weights: [400, 700],
      styles: ["normal"],
      subsets: ["latin"],
      fallbacks: ["ui-monospace", "monospace"],
    },
  ],

  security: {
    csp: {
      directives: [
        "default-src 'self'",
        "img-src 'self' data:",
        "font-src 'self'",
        "connect-src 'self'",
        "frame-src https://www.youtube-nocookie.com",
        "object-src 'none'",
        "base-uri 'self'",
        "form-action 'self'",
        "upgrade-insecure-requests",
      ],
      scriptDirective: {
        // Cloudflare Web Analytics (injetado pela Cloudflare no HTML)
        resources: ["'self'", "https://static.cloudflareinsights.com"],
      },
    },
  },

  vite: {
    plugins: [tailwindcss()],
  },
});
