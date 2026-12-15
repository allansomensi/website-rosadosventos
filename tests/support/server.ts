/**
 * Servidor dos testes de ponta a ponta.
 *
 * Gera dois builds do site com agendas de exemplo (tests/fixtures) e a data
 * simulada de 10/03/2026, e serve cada um numa porta, imitando o Cloudflare:
 * /loja -> loja.html, cabeçalhos de public/_headers e 404.html para o resto.
 *
 * Uso (o Playwright chama sozinho): node tests/support/server.ts
 */
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { readFile, stat } from "node:fs/promises";
import { createServer } from "node:http";
import { extname, join, normalize } from "node:path";
import { AGENDA_URL, BUILD_NOW, VAZIA_URL } from "./constants.ts";

const SITES = [
  {
    port: Number(new URL(AGENDA_URL).port),
    outDir: ".tests/agenda",
    agenda: "tests/fixtures/agenda.yaml",
  },
  {
    port: Number(new URL(VAZIA_URL).port),
    outDir: ".tests/vazia",
    agenda: "tests/fixtures/agenda-vazia.yaml",
  },
];

const TYPES: Record<string, string> = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css",
  ".js": "text/javascript",
  ".json": "application/json",
  ".xml": "application/xml",
  ".txt": "text/plain; charset=utf-8",
  ".avif": "image/avif",
  ".webp": "image/webp",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".ico": "image/x-icon",
  ".svg": "image/svg+xml",
  ".woff2": "font/woff2",
};

/** Cabeçalhos de "/*" em public/_headers */
const headers = Object.fromEntries(
  readFileSync("public/_headers", "utf8")
    .split("/_astro/*")[0]!
    .split("\n")
    .filter((line) => /^\s+\S+:/.test(line))
    .map((line) => {
      const [name, ...value] = line.trim().split(":");
      return [name!, value.join(":").trim()];
    }),
);

// Um build por vez: os dois compartilham o cache de conteúdo do Astro
if (!process.argv.includes("--no-build")) {
  for (const site of SITES) {
    execFileSync("pnpm", ["exec", "astro", "build", "--force", "--outDir", site.outDir], {
      stdio: "inherit",
      env: { ...process.env, AGENDA_FILE: site.agenda, AGENDA_NOW: BUILD_NOW },
    });
  }
}

async function resolve(root: string, pathname: string) {
  const path = normalize(decodeURIComponent(pathname)).replace(/^(\.\.[/\\])+/, "");
  const candidates = path.endsWith("/") ? [join(path, "index.html")] : [path, `${path}.html`];
  for (const candidate of candidates) {
    const file = join(root, candidate);
    if ((await stat(file).catch(() => null))?.isFile()) return file;
  }
  return null;
}

for (const site of SITES) {
  createServer(async (req, res) => {
    const { pathname } = new URL(req.url ?? "/", "http://localhost");
    const file = await resolve(site.outDir, pathname);
    const served = file ?? join(site.outDir, "404.html");
    res.writeHead(file ? 200 : 404, {
      ...headers,
      "Content-Type": TYPES[extname(served)] ?? "application/octet-stream",
    });
    const body = await readFile(served);
    res.end(body);
  }).listen(site.port, "127.0.0.1", () => {
    console.log(`${site.agenda} -> http://127.0.0.1:${site.port}`);
  });
}
