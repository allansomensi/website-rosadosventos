import type { CollectionEntry } from "astro:content";

export type Produto = CollectionEntry<"produtos">["data"] & { id: string };

/** Mesma ordem do site antigo: destaques, depois "ordem" e, por fim, nome */
export function sortProdutos(entries: CollectionEntry<"produtos">[]): Produto[] {
  return entries
    .map(({ id, data }) => ({ ...data, id }))
    .sort(
      (a, b) =>
        Number(b.destaque) - Number(a.destaque) ||
        (a.ordem ?? Infinity) - (b.ordem ?? Infinity) ||
        a.nome.localeCompare(b.nome, "pt-BR"),
    );
}
