/**
 * Cabeçalho: fundo sólido ao rolar, esconde ao descer e reaparece ao subir,
 * destaca a seção visível da home e controla o menu mobile.
 */

/** Seções da home que acendem cada link do menu durante o scroll */
const SECTION_TO_LINK: Record<string, string> = {
  agenda: "agenda",
  sobre: "sobre",
  musicos: "sobre",
  contato: "contato",
};

const root = document.querySelector<HTMLElement>("[data-site-header]");

if (root) {
  const isHome = root.hasAttribute("data-home");
  const toggle = root.querySelector<HTMLButtonElement>("[data-menu-toggle]")!;
  const menu = root.querySelector<HTMLElement>("#menu-mobile")!;
  const sectionLinks = root.querySelectorAll<HTMLAnchorElement>("a[data-section]");

  let isOpen = false;
  let scrolled = false;
  let hidden = false;
  let lastY = 0;

  const setFlag = (name: string, on: boolean) => {
    if (on) root.setAttribute(name, "");
    else root.removeAttribute(name);
  };

  const render = () => {
    setFlag("data-open", isOpen);
    setFlag("data-solid", scrolled || isOpen || !isHome);
    setFlag("data-hidden", hidden && !isOpen);
  };

  // Fundo ao rolar + esconde ao descer / mostra ao subir
  const onScroll = () => {
    const y = window.scrollY;
    const delta = y - lastY;
    scrolled = y > 24;
    if (y <= 480 || delta < -6) hidden = false;
    else if (delta > 6) hidden = true;
    lastY = y;
    render();
  };

  // Link ativo conforme a seção da home que está no meio da tela
  let frame = 0;
  const updateActiveSection = () => {
    frame = 0;
    const line = window.innerHeight * 0.45;
    const current = Object.keys(SECTION_TO_LINK).find((id) => {
      const rect = document.getElementById(id)?.getBoundingClientRect();
      return rect && rect.top <= line && rect.bottom > line;
    });
    const active = current ? SECTION_TO_LINK[current] : null;
    sectionLinks.forEach((link) => {
      if (link.dataset.section === active) link.setAttribute("aria-current", "page");
      else link.removeAttribute("aria-current");
    });
  };

  onScroll();
  window.addEventListener("scroll", onScroll, { passive: true });

  if (isHome) {
    updateActiveSection();
    window.addEventListener(
      "scroll",
      () => {
        if (!frame) frame = requestAnimationFrame(updateActiveSection);
      },
      { passive: true },
    );
  }

  // Menu mobile: trava o scroll, ESC fecha, foco preso dentro do menu
  const onKey = (e: KeyboardEvent) => {
    if (e.key === "Escape") {
      setOpen(false);
      return;
    }
    if (e.key !== "Tab") return;

    const focusables = root.querySelectorAll<HTMLElement>(
      'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])',
    );
    const visible = Array.from(focusables).filter((el) => el.offsetParent !== null);
    const first = visible[0];
    const last = visible[visible.length - 1];

    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault();
      last?.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault();
      first?.focus();
    }
  };

  function setOpen(open: boolean) {
    if (open === isOpen) return;
    isOpen = open;
    toggle.setAttribute("aria-expanded", String(open));
    toggle.setAttribute("aria-label", open ? "Fechar menu" : "Abrir menu");
    menu.inert = !open;
    document.body.style.overflow = open ? "hidden" : "";
    if (open) {
      document.addEventListener("keydown", onKey);
    } else {
      document.removeEventListener("keydown", onKey);
      toggle.focus({ preventScroll: true });
    }
    render();
  }

  toggle.addEventListener("click", () => setOpen(!isOpen));
  root
    .querySelectorAll("[data-menu-close]")
    .forEach((link) => link.addEventListener("click", () => setOpen(false)));
}
