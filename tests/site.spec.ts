import { expect, test, type Page } from "@playwright/test";

const ROUTES = [
  { path: "/", status: 200 },
  { path: "/loja", status: 200 },
  { path: "/contratante", status: 200 },
  { path: "/pagina-que-nao-existe", status: 404 },
];

/**
 * Registra erros de console, exceções e violações de CSP da página.
 * Requisições externas (YouTube etc.) recebem uma resposta vazia, para o
 * teste não depender da rede.
 */
async function watchErrors(page: Page) {
  const errors: string[] = [];
  page.on("console", (msg) => {
    // O 404 da própria página de erro é esperado
    if (msg.type() === "error" && !msg.location().url.includes("/pagina-que-nao-existe")) {
      errors.push(`console: ${msg.text()}`);
    }
  });
  page.on("pageerror", (err) => errors.push(`exceção: ${err.message}`));
  await page.exposeFunction("reportCspViolation", (text: string) => errors.push(`CSP: ${text}`));
  await page.addInitScript(() => {
    document.addEventListener("securitypolicyviolation", (e) => {
      // @ts-expect-error função exposta pelo Playwright
      window.reportCspViolation(`${e.violatedDirective} bloqueou ${e.blockedURI}`);
    });
  });
  await page.route(
    (url) => url.hostname !== "127.0.0.1",
    (route) => route.fulfill({ status: 200, contentType: "text/html", body: "" }),
  );
  return errors;
}

/** Rola até o fim para carregar as imagens lazy e espera elas chegarem */
async function scrollThrough(page: Page) {
  const height = await page.evaluate(() => document.body.scrollHeight);
  const step = page.viewportSize()!.height / 2;
  for (let y = 0; y < height; y += step) {
    await page.evaluate((top) => scrollTo(0, top), y);
    await page.waitForTimeout(50);
  }
  // Imagens escondidas (menu fechado) ou fora da tela na horizontal
  // (carrossel do mobile) só carregam quando aparecem: não espera por elas
  await expect
    .poll(() =>
      page.evaluate(() =>
        [...document.images]
          .filter((img) => {
            const { left, right } = img.getBoundingClientRect();
            const onScreen = right > 0 && left < innerWidth;
            return onScreen && img.checkVisibility({ visibilityProperty: true });
          })
          .filter((img) => !img.complete || !img.naturalWidth)
          .map((img) => img.currentSrc || img.src),
      ),
    )
    .toEqual([]);
}

for (const route of ROUTES) {
  test(`${route.path} carrega sem erros nem violações de CSP`, async ({ page }) => {
    const errors = await watchErrors(page);
    const response = await page.goto(route.path);
    expect(response?.status()).toBe(route.status);
    await scrollThrough(page);
    await page.waitForLoadState("networkidle");

    expect(errors).toEqual([]);
  });
}

test("menu mobile abre, fecha com Esc e prende o foco", async ({ page, isMobile }) => {
  test.skip(!isMobile, "só no mobile");
  const errors = await watchErrors(page);
  await page.goto("/");

  const toggle = page.getByRole("button", { name: "Abrir menu" });
  await toggle.click();
  const menu = page.getByRole("navigation", { name: "Menu" });
  await expect(menu).toBeVisible();
  await expect(page.locator("body")).toHaveCSS("overflow", "hidden");

  await page.keyboard.press("Escape");
  await expect(menu).toBeHidden();
  await expect(toggle).toBeFocused();

  await toggle.click();
  await menu.getByRole("link", { name: "Agenda" }).click();
  await expect(menu).toBeHidden();
  await expect(page).toHaveURL(/#agenda$/);
  expect(errors).toEqual([]);
});

test("player de vídeo abre o YouTube sem violar a CSP", async ({ page }) => {
  const errors = await watchErrors(page);
  await page.goto("/contratante");

  await page.getByRole("button", { name: /^Assistir: .*Jump - Odeon 2026/ }).click();
  const player = page.locator("[data-video-player]");
  await expect(player).toBeVisible();
  await expect(player.locator("iframe")).toHaveAttribute(
    "src",
    /^https:\/\/www\.youtube-nocookie\.com\/embed\/r3NW3Cx0Vds/,
  );

  await player.getByRole("button", { name: "Fechar vídeo" }).click();
  await expect(player).toBeHidden();
  await expect(player.locator("iframe")).toHaveCount(0);
  expect(errors).toEqual([]);
});

test("loja: escolher tamanho entra na mensagem do WhatsApp", async ({ page }) => {
  const errors = await watchErrors(page);
  await page.goto("/loja");

  const product = page.locator("[data-product]").first();
  const order = product.locator("[data-order]");
  await expect(order).not.toHaveAttribute("href", /tamanho/);

  await product.getByRole("radio", { name: "G", exact: true }).click();
  await expect(product.getByRole("radio", { name: "G", exact: true })).toHaveAttribute(
    "aria-checked",
    "true",
  );
  await expect(order).toHaveAttribute("href", /^https:\/\/wa\.me\/\d+\?text=.*tamanho%20\*G\*/);
  expect(errors).toEqual([]);
});

test("botão de copiar o email", async ({ page, context, browserName }) => {
  test.skip(browserName !== "chromium");
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  const errors = await watchErrors(page);
  await page.goto("/#contato");

  const button = page.locator('[data-copy="contato@bandarosadosventos.com.br"]');
  await button.click();
  await expect(button).toHaveAttribute("data-copied", "");
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(
    "contato@bandarosadosventos.com.br",
  );
  expect(errors).toEqual([]);
});
