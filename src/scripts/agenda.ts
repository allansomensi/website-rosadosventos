/**
 * Esconde os shows que já passaram desde o último deploy.
 *
 * Cada show sai do HTML com a data/hora em que expira (data-expira, fim do
 * dia do show em São Paulo). Este script remove os vencidos e recalcula o
 * selo "Próximo", o contador, o "Ver mais" e o estado vazio, além do
 * "Próximo show" do banner. Sem JavaScript, a página continua correta até a
 * data do build.
 */

const now = Date.now();
const isExpired = (el: HTMLElement) => Date.parse(el.dataset.expira ?? "") <= now;

// Banner: mostra só o primeiro show que ainda não passou
const heroShows = [...document.querySelectorAll<HTMLElement>("[data-hero-show]")];
heroShows.filter(isExpired).forEach((el) => el.remove());
heroShows
  .filter((el) => el.isConnected)
  .forEach((el, i) => {
    el.hidden = i > 0;
  });

const section = document.querySelector<HTMLElement>("[data-agenda]");

if (section) {
  const initialCount = Number(section.dataset.initialCount);
  const threshold = Number(section.dataset.collapseThreshold);
  const list = section.querySelector<HTMLElement>("[data-agenda-list]")!;
  const empty = section.querySelector<HTMLElement>("[data-agenda-empty]")!;
  const counter = section.querySelector<HTMLElement>("[data-agenda-counter]")!;
  const count = section.querySelector<HTMLElement>("[data-agenda-count]")!;
  const countLabel = section.querySelector<HTMLElement>("[data-agenda-count-label]")!;
  const moreWrapper = section.querySelector<HTMLElement>("[data-agenda-more-wrapper]")!;
  const more = section.querySelector<HTMLButtonElement>("[data-agenda-more]")!;
  const moreLabel = section.querySelector<HTMLElement>("[data-agenda-more-label]")!;

  const all = [...section.querySelectorAll<HTMLElement>("[data-show-item]")];
  all.filter(isExpired).forEach((el) => el.remove());
  const items = all.filter((el) => el.isConnected);
  const confirmed = items.filter((el) => !el.hasAttribute("data-cancelado"));
  const next = confirmed[0];

  // Selo "Próximo" no primeiro show não cancelado (lista e detalhes)
  items.forEach((el) => {
    const isNext = el === next;
    el.querySelector<HTMLElement>("[data-next-badge]")!.hidden = !isNext;
    el.querySelector<HTMLElement>("[data-next-label]")!.hidden = !isNext;
    el.querySelector<HTMLElement>("[data-details-label]")!.hidden = isNext;
  });

  // Contador de datas confirmadas
  counter.hidden = confirmed.length === 0;
  count.textContent = String(confirmed.length).padStart(2, "0");
  countLabel.textContent = confirmed.length === 1 ? "data confirmada" : "datas confirmadas";

  // Estado vazio
  list.hidden = items.length === 0;
  empty.hidden = items.length > 0;

  // "Ver mais N datas"
  const collapsible = items.length >= threshold;
  let expanded = false;
  const renderCollapse = () => {
    items.forEach((el, i) => {
      el.hidden = collapsible && !expanded && i >= initialCount;
    });
    moreWrapper.hidden = !collapsible;
    more.setAttribute("aria-expanded", String(expanded));
    moreLabel.textContent = expanded
      ? "Mostrar menos"
      : `Ver mais ${items.length - initialCount} datas`;
  };
  renderCollapse();
  more.addEventListener("click", () => {
    expanded = !expanded;
    renderCollapse();
  });
}
