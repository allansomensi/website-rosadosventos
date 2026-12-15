import { defineCollection } from "astro:content";
import { file, glob } from "astro/loaders";
import { z } from "astro/zod";
import { parse } from "yaml";
import { zonedDate } from "@/lib/datas";

const slugify = (text: string) =>
  text
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

/** Lê um YAML com um único objeto (seções da página) */
const singleton = (path: string) =>
  file(path, {
    parser: (text) => [{ id: "principal", ...parse(text) }],
  });

/** Objeto que recusa campos desconhecidos (erro de digitação vira erro de build) */
const entry = <T extends z.core.$ZodLooseShape>(shape: T) =>
  z.strictObject(
    { id: z.string().optional(), ...shape },
    {
      error: (issue) =>
        issue.code === "unrecognized_keys"
          ? `campo desconhecido: ${issue.keys.join(", ")} (confira a grafia)`
          : undefined,
    },
  );

const texto = z.string().trim().min(1, "não pode ficar vazio");
/** Link interno (#ancora ou /pagina) ou externo (https://) */
const link = z.union([
  z.url({ protocol: /^https?$/ }),
  z.string().regex(/^[#/]/, "use um link https://, /pagina ou #secao"),
]);

// ---------------------------------------------------------------------------
// Agenda
// ---------------------------------------------------------------------------

const agenda = defineCollection({
  // AGENDA_FILE: só para testes (agenda de exemplo com shows passados etc.)
  loader: file(process.env.AGENDA_FILE ?? "src/content/agenda.yaml", {
    parser: (text) => {
      const shows: unknown = parse(text) ?? [];
      if (!Array.isArray(shows)) {
        throw new Error('agenda.yaml: cada show precisa começar com "- data:" (uma lista).');
      }
      const seen = new Map<string, number>();
      return shows.map((show: Record<string, unknown>) => {
        const base = slugify(`${String(show.data)}-${String(show.local)}`);
        const count = (seen.get(base) ?? 0) + 1;
        seen.set(base, count);
        return { ...show, id: count > 1 ? `${base}-${count}` : base };
      });
    },
  }),
  schema: entry({
    data: z
      .string({ error: "informe a data no formato ANO-MÊS-DIA, ex.: 2027-03-20" })
      .regex(/^\d{4}-\d{2}-\d{2}$/, "use o formato ANO-MÊS-DIA, ex.: 2027-03-20"),
    hora: z
      .string({ error: 'informe a hora entre aspas, ex.: "21:30"' })
      .regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'use o formato "HH:MM", ex.: "21:30"')
      .optional(),
    local: texto,
    cidade: texto,
    uf: z.string().regex(/^[A-Z]{2}$/, "use a sigla do estado em maiúsculas, ex.: RS"),
    endereco: texto.optional(),
    mapa: z.url({ protocol: /^https$/ }).optional(),
    ingressos: z.url({ protocol: /^https$/ }).optional(),
    status: z
      .enum(["confirmado", "esgotado", "cancelado"], {
        error: "use confirmado, esgotado ou cancelado",
      })
      .default("confirmado"),
    observacao: texto.optional(),
  }).transform((show, ctx) => {
    const [year, month, day] = show.data.split("-").map(Number) as [number, number, number];
    const [hour, minute] = (show.hora ?? "00:00").split(":").map(Number) as [number, number];
    const inicio = zonedDate(year, month, day, hour, minute);
    const calendar = new Date(Date.UTC(year, month - 1, day));
    if (calendar.getUTCMonth() !== month - 1 || calendar.getUTCDate() !== day) {
      ctx.addIssue({ code: "custom", message: `a data ${show.data} não existe`, path: ["data"] });
      return z.NEVER;
    }
    return {
      ...show,
      inicio,
      /** O show some do site no fim do dia (00:00 do dia seguinte em SP) */
      expira: zonedDate(year, month, day + 1),
    };
  }),
});

// ---------------------------------------------------------------------------
// Seções e páginas
// ---------------------------------------------------------------------------

const hero = defineCollection({
  loader: singleton("src/content/hero.yaml"),
  schema: ({ image }) =>
    entry({
      subtitulo: texto.optional(),
      titulo: texto,
      destaque: texto.optional(),
      botao: z.strictObject({ texto, link }).optional(),
      imagem: z.strictObject({ desktop: image(), mobile: image(), alt: texto }),
    }),
});

const sobre = defineCollection({
  loader: glob({ pattern: "sobre.md", base: "src/content" }),
  schema: ({ image }) => entry({ titulo: texto, imagem: image(), alt: texto }),
});

const destaques = defineCollection({
  loader: singleton("src/content/destaques.yaml"),
  schema: ({ image }) =>
    entry({
      titulo: texto,
      cards: z
        .array(
          z.strictObject({
            titulo: texto,
            descricao: texto,
            link,
            textoLink: texto,
            imagem: image(),
            alt: texto,
          }),
        )
        .min(1)
        .max(3, "no máximo 3 cards"),
    }),
});

const musicos = defineCollection({
  loader: file("src/content/musicos.yaml"),
  schema: ({ image }) =>
    entry({
      ordem: z.number().int(),
      nome: texto,
      funcao: texto,
      descricao: texto,
      foto: image(),
      alt: texto,
    }),
});

const produtos = defineCollection({
  loader: file("src/content/produtos.yaml"),
  schema: ({ image }) =>
    entry({
      ordem: z.number().int().optional(),
      nome: texto,
      categoria: z.enum(["vestuario", "acessorios", "decoracao", "outros"]),
      descricao: texto,
      preco: z.number().positive(),
      tamanhos: z.array(z.enum(["PP", "P", "M", "G", "GG", "XGG", "Único"])).default([]),
      destaque: z.boolean().default(false),
      disponivel: z.boolean().default(true),
      imagens: z
        .array(z.strictObject({ src: image(), alt: texto }))
        .min(1, "adicione ao menos uma imagem"),
    }),
});

const contato = defineCollection({
  loader: singleton("src/content/contato.yaml"),
  schema: entry({
    titulo: texto,
    subtitulo: texto,
    email: z.email(),
    whatsapp: z
      .array(
        z.strictObject({
          texto,
          url: z.url({ hostname: /^wa\.me$/ }),
        }),
      )
      .min(1),
    redes: z.array(
      z.strictObject({
        plataforma: z.enum(["instagram", "facebook", "youtube"]),
        url: z.url({ protocol: /^https?$/ }),
      }),
    ),
  }),
});

const contratante = defineCollection({
  loader: singleton("src/content/contratante.yaml"),
  schema: ({ image }) =>
    entry({
      titulo: texto,
      subtitulo: texto,
      descricao: texto,
      portfolio: z.url({ protocol: /^https$/ }).optional(),
      drive: z.url({ protocol: /^https$/ }).optional(),
      videos: z
        .array(
          z.strictObject({
            titulo: texto,
            youtube: z.url({
              hostname: /^(youtu\.be|(www\.)?youtube\.com)$/,
            }),
            miniatura: image(),
          }),
        )
        .max(2, "no máximo 2 vídeos")
        .default([]),
    }),
});

export const collections = {
  agenda,
  hero,
  sobre,
  destaques,
  musicos,
  produtos,
  contato,
  contratante,
};
