import { expect, test, type Page } from "@playwright/test";
import { BUILD_NOW, VAZIA_URL } from "./support/constants.ts";

/**
 * Agenda de exemplo (tests/fixtures/agenda.yaml), build em 10/03/2026:
 *   01/03 Show Passado        -> já passou, fica fora do build
 *   12/03 Bar do Teste        -> próximo show
 *   14/03 Festa Cancelada     -> cancelado
 *   20/03 Casa Esgotada       -> esgotado, com link de ingressos
 *   05/04 Clube Completo      -> sem hora, com todos os campos opcionais
 *   02/05 a 03/10             -> mais 6 shows (lista recolhida com "Ver mais")
 */

/** Abre a home com o relógio do navegador na data informada */
async function openAt(page: Page, date: string, url = "/") {
  await page.clock.setFixedTime(new Date(date));
  await page.goto(url);
}

const agenda = (page: Page) => page.locator("[data-agenda]");
const items = (page: Page) => agenda(page).locator("[data-show-item]");
const item = (page: Page, local: string) =>
  items(page).filter({ has: page.getByRole("heading", { name: local, exact: true }) });
const heroShow = (page: Page) => page.locator("[data-hero-show]:visible");
const counter = (page: Page) => agenda(page).locator("[data-agenda-counter]");
const more = (page: Page) => agenda(page).locator("[data-agenda-more]");
const empty = (page: Page) => agenda(page).getByText("Nenhum show agendado");

async function eventsJsonLd(page: Page) {
  const json = await agenda(page).locator('script[type="application/ld+json"]').textContent();
  return JSON.parse(json ?? "[]") as Record<string, any>[];
}

test.describe("na data do build", () => {
  test.beforeEach(({ page }) => openAt(page, BUILD_NOW));

  test("lista só os shows futuros, em ordem", async ({ page, request }) => {
    const html = await (await request.get("/")).text();
    expect(html).not.toContain("Show Passado");

    await expect(items(page)).toHaveCount(10);
    await expect(items(page).first()).toContainText("Bar do Teste");
    await expect(items(page).last()).toContainText("Show Outubro");
    await expect(counter(page)).toHaveText("09datas confirmadas");
  });

  test("marca o próximo show na lista e no banner", async ({ page }) => {
    await expect(agenda(page).locator("[data-next-badge]:visible")).toHaveCount(1);
    await expect(item(page, "Bar do Teste").locator("[data-next-badge]")).toBeVisible();
    await expect(heroShow(page)).toHaveCount(1);
    await expect(heroShow(page)).toContainText("12 Mar · Bar do Teste, Caxias do Sul/RS");
  });

  test("recolhe a lista e mostra o resto com Ver mais", async ({ page }) => {
    await expect(items(page).locator("visible=true")).toHaveCount(6);
    await expect(more(page)).toHaveText("Ver mais 4 datas");
    await expect(more(page)).toHaveAttribute("aria-expanded", "false");

    await more(page).click();
    await expect(items(page).locator("visible=true")).toHaveCount(10);
    await expect(more(page)).toHaveText("Mostrar menos");
    await expect(more(page)).toHaveAttribute("aria-expanded", "true");

    await more(page).click();
    await expect(items(page).locator("visible=true")).toHaveCount(6);
  });

  test("mostra show cancelado riscado e sem ingressos", async ({ page }) => {
    const show = item(page, "Festa Cancelada");
    await expect(show.getByText("Cancelado", { exact: true })).toBeVisible();
    await expect(show.getByRole("heading")).toHaveCSS("text-decoration-line", "line-through");
    await expect(show.getByRole("link", { name: /ingresso/i })).toHaveCount(0);

    await show.getByRole("button", { name: /Ver detalhes/ }).click();
    const dialog = page.getByRole("dialog", { name: "Festa Cancelada" });
    await expect(dialog).toBeVisible();
    await expect(dialog).toContainText("Show cancelado");
    await expect(dialog).toContainText("Adiado por causa da chuva.");
    await expect(dialog.getByRole("link", { name: /Comprar ingresso|Google Agenda/ })).toHaveCount(
      0,
    );
  });

  test("mostra show esgotado sem botão de compra", async ({ page }) => {
    const show = item(page, "Casa Esgotada");
    await expect(show.getByText("Esgotado", { exact: true })).toBeVisible();
    await expect(show.getByRole("link", { name: /ingresso/i })).toHaveCount(0);
  });

  test("mostra todos os campos opcionais nos detalhes", async ({ page }) => {
    await more(page).click();
    const show = item(page, "Clube Completo");
    await expect(show).toContainText("A confirmar");
    await expect(
      show.getByRole("link", { name: "Comprar ingresso para Clube Completo" }),
    ).toHaveAttribute("href", "https://ingressos.example.com/clube");

    await show.getByRole("button", { name: /Ver detalhes/ }).click();
    const dialog = page.getByRole("dialog", { name: "Clube Completo" });
    await expect(dialog).toBeVisible();
    await expect(dialog).toContainText("Detalhes do show");
    await expect(dialog).toContainText("Rua das Flores, 123 - Centro");
    await expect(dialog).toContainText("Domingo, 05 de Abr de 2026");
    await expect(dialog).toContainText("Classificação 18 anos.");
    await expect(dialog.getByRole("link", { name: "Como chegar" })).toHaveAttribute(
      "href",
      "https://maps.example.com/clube",
    );

    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();
  });

  test("gera dados estruturados de cada show", async ({ page }) => {
    const events = await eventsJsonLd(page);
    expect(events).toHaveLength(10);
    const byName = (local: string) => events.find((e) => e.location.name === local)!;

    for (const event of events) {
      expect(event["@type"]).toBe("Event");
      expect(event.performer).toMatchObject({ "@type": "MusicGroup", name: "Rosa dos Ventos" });
      expect(event.location.address).toMatchObject({
        "@type": "PostalAddress",
        addressCountry: "BR",
      });
    }

    expect(byName("Bar do Teste")).toMatchObject({
      startDate: "2026-03-12T20:00:00-03:00",
      eventStatus: "https://schema.org/EventScheduled",
    });
    expect(byName("Bar do Teste")).not.toHaveProperty("offers");

    expect(byName("Festa Cancelada")).toMatchObject({
      eventStatus: "https://schema.org/EventCancelled",
      description: "Adiado por causa da chuva.",
    });

    expect(byName("Casa Esgotada").offers).toEqual({
      "@type": "Offer",
      url: "https://ingressos.example.com/esgotado",
      availability: "https://schema.org/SoldOut",
    });

    expect(byName("Clube Completo")).toMatchObject({
      startDate: "2026-04-05",
      location: {
        "@type": "Place",
        hasMap: "https://maps.example.com/clube",
        address: {
          streetAddress: "Rua das Flores, 123 - Centro",
          addressLocality: "Florianópolis",
          addressRegion: "SC",
        },
      },
      offers: { availability: "https://schema.org/InStock" },
    });
  });

  test("gera dados estruturados da banda", async ({ page }) => {
    const scripts = await page.locator('head script[type="application/ld+json"]').allTextContents();
    const band = scripts.map((s) => JSON.parse(s)).find((d) => d["@type"] === "MusicGroup");
    expect(band).toMatchObject({
      name: "Rosa dos Ventos",
      email: "contato@bandarosadosventos.com.br",
    });
    expect(band.sameAs).toEqual([
      expect.stringContaining("instagram.com"),
      expect.stringContaining("facebook.com"),
      expect.stringContaining("youtube.com"),
    ]);
  });
});

test.describe("shows que passaram depois do build", () => {
  test("somem da lista e do banner no dia seguinte", async ({ page }) => {
    await openAt(page, "2026-03-13T10:00:00-03:00");

    await expect(items(page)).toHaveCount(9);
    await expect(item(page, "Bar do Teste")).toHaveCount(0);
    // O cancelado não vira o "próximo"
    await expect(item(page, "Casa Esgotada").locator("[data-next-badge]")).toBeVisible();
    await expect(agenda(page).locator("[data-next-badge]:visible")).toHaveCount(1);
    await expect(heroShow(page)).toContainText("Casa Esgotada");
    await expect(counter(page)).toHaveText("08datas confirmadas");
    await expect(more(page)).toHaveText("Ver mais 3 datas");
  });

  test("continuam aparecendo até o fim do dia do show", async ({ page }) => {
    await openAt(page, "2026-03-12T23:59:00-03:00");
    await expect(items(page)).toHaveCount(10);
    await expect(heroShow(page)).toContainText("Bar do Teste");
  });

  test("a lista deixa de ser recolhida quando sobram poucas datas", async ({ page }) => {
    await openAt(page, "2026-03-15T09:00:00-03:00");
    await expect(items(page)).toHaveCount(8);
    await expect(items(page).locator("visible=true")).toHaveCount(8);
    await expect(more(page)).toBeHidden();
    await expect(counter(page)).toHaveText("08datas confirmadas");
  });

  test("resta um show: contador no singular", async ({ page }) => {
    await openAt(page, "2026-09-10T12:00:00-03:00");
    await expect(items(page)).toHaveCount(1);
    await expect(counter(page)).toHaveText("01data confirmada");
  });

  test("todos passaram: mostra o estado vazio", async ({ page }) => {
    await openAt(page, "2026-11-01T12:00:00-03:00");
    await expect(items(page)).toHaveCount(0);
    await expect(empty(page)).toBeVisible();
    await expect(counter(page)).toBeHidden();
    await expect(heroShow(page)).toHaveCount(0);
  });
});

test.describe("agenda vazia no build", () => {
  test("mostra o estado vazio sem dados de evento", async ({ page }) => {
    await openAt(page, BUILD_NOW, VAZIA_URL);
    await expect(empty(page)).toBeVisible();
    await expect(items(page)).toHaveCount(0);
    await expect(counter(page)).toBeHidden();
    await expect(heroShow(page)).toHaveCount(0);
    await expect(agenda(page).locator('script[type="application/ld+json"]')).toHaveCount(0);
  });
});
