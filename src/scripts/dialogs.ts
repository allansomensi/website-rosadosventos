/**
 * Diálogos nativos (<dialog>): detalhes dos shows e player de vídeo.
 * Abre com [data-dialog-open="id"], fecha no botão, no ESC e no fundo.
 */

const dialogs = document.querySelectorAll<HTMLDialogElement>("dialog[data-dialog]");

dialogs.forEach((dialog) => {
  dialog.addEventListener("close", () => {
    document.body.style.overflow = "";
    dialog.dispatchEvent(new Event("dialog:closed"));
  });
  // Clique no fundo (fora do conteúdo) fecha
  dialog.addEventListener("click", (event) => {
    if (event.target === dialog) dialog.close();
  });
  dialog
    .querySelectorAll("[data-dialog-close]")
    .forEach((button) => button.addEventListener("click", () => dialog.close()));
});

document.querySelectorAll<HTMLElement>("[data-dialog-open]").forEach((trigger) => {
  trigger.addEventListener("click", () => {
    const dialog = document.getElementById(trigger.dataset.dialogOpen ?? "");
    if (!(dialog instanceof HTMLDialogElement)) return;
    dialog.dispatchEvent(new CustomEvent("dialog:open", { detail: trigger }));
    dialog.showModal();
    document.body.style.overflow = "hidden";
  });
});

// Compartilhar show (Web Share API ou cópia do link)
document.querySelectorAll<HTMLButtonElement>("[data-share]").forEach((button) => {
  const label = button.querySelector<HTMLElement>("[data-share-label]");
  let timer: ReturnType<typeof setTimeout> | undefined;

  button.addEventListener("click", async () => {
    const url = `${window.location.origin}/#agenda`;
    const text = button.dataset.share ?? "";
    try {
      if (navigator.share) {
        await navigator.share({ title: "Rosa dos Ventos", text, url });
        return;
      }
      await navigator.clipboard.writeText(`${text}\n${url}`);
    } catch {
      return; // usuário cancelou o compartilhamento
    }
    button.toggleAttribute("data-shared", true);
    if (label) label.textContent = "Link copiado";
    clearTimeout(timer);
    timer = setTimeout(() => {
      button.removeAttribute("data-shared");
      if (label) label.textContent = "Compartilhar";
    }, 2500);
  });
});
