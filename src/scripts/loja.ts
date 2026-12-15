/** Loja: filtro por categoria, galeria de fotos e escolha de tamanho */

const products = [...document.querySelectorAll<HTMLElement>("[data-product]")];

// Filtro por categoria
const filters = [...document.querySelectorAll<HTMLButtonElement>("[data-filter]")];
filters.forEach((button) => {
  button.addEventListener("click", () => {
    const categoria = button.dataset.filter;
    filters.forEach((b) => b.setAttribute("aria-pressed", String(b === button)));
    products.forEach((product) => {
      product.hidden = categoria !== "todos" && product.dataset.categoria !== categoria;
    });
  });
});

products.forEach((product) => {
  // Galeria: arraste no mobile, setas e pontos no desktop
  const track = product.querySelector<HTMLElement>("[data-gallery]");
  const dots = [...product.querySelectorAll<HTMLButtonElement>("[data-gallery-dot]")];
  if (track && dots.length > 1) {
    let active = 0;
    const goTo = (index: number) => {
      const clamped = (index + dots.length) % dots.length;
      track.scrollTo({ left: clamped * track.clientWidth, behavior: "smooth" });
    };
    track.addEventListener(
      "scroll",
      () => {
        active = Math.round(track.scrollLeft / track.clientWidth);
        dots.forEach((dot, i) => dot.setAttribute("aria-current", String(i === active)));
      },
      { passive: true },
    );
    dots.forEach((dot, i) => dot.addEventListener("click", () => goTo(i)));
    product.querySelector("[data-gallery-prev]")?.addEventListener("click", () => goTo(active - 1));
    product.querySelector("[data-gallery-next]")?.addEventListener("click", () => goTo(active + 1));
  }

  // Tamanho: entra na mensagem pronta do WhatsApp
  const sizes = [...product.querySelectorAll<HTMLButtonElement>("[data-size]")];
  const sizeLabel = product.querySelector<HTMLElement>("[data-size-label]");
  const order = product.querySelector<HTMLAnchorElement>("[data-order]");
  const { nome, preco, whatsapp } = product.dataset;

  sizes.forEach((button) => {
    button.addEventListener("click", () => {
      const selected = button.getAttribute("aria-checked") !== "true";
      sizes.forEach((b) => b.setAttribute("aria-checked", String(b === button && selected)));
      const tamanho = selected ? button.dataset.size : undefined;
      if (sizeLabel) {
        sizeLabel.hidden = !tamanho;
        sizeLabel.textContent = tamanho ? `· ${tamanho}` : "";
      }
      if (order && whatsapp) {
        const message = `Olá! Vi o produto *${nome}* (${preco}) na loja de vocês${
          tamanho ? `, tamanho *${tamanho}*,` : ""
        } e tenho interesse. Podemos conversar?`;
        order.href = `${whatsapp.split("?")[0]}?text=${encodeURIComponent(message)}`;
      }
    });
  });
});
