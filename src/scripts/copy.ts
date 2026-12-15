/** Botões "copiar" (ex.: e-mail) */
document.querySelectorAll<HTMLButtonElement>("[data-copy]").forEach((button) => {
  const label = button.dataset.label ?? "Copiar";
  const status = button.querySelector<HTMLElement>("[data-copy-status]");
  let timer: ReturnType<typeof setTimeout> | undefined;

  button.addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(button.dataset.copy ?? "");
    } catch {
      return; // clipboard indisponível (ex.: contexto inseguro)
    }
    button.toggleAttribute("data-copied", true);
    button.setAttribute("aria-label", "Copiado!");
    button.title = "Copiado!";
    if (status) status.textContent = "Copiado para a área de transferência";
    clearTimeout(timer);
    timer = setTimeout(() => {
      button.removeAttribute("data-copied");
      button.setAttribute("aria-label", label);
      button.title = label;
      if (status) status.textContent = "";
    }, 2000);
  });
});
