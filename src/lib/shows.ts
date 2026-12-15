import { getCollection, type CollectionEntry } from "astro:content";
import { SITE_NAME, SITE_URL } from "./site";
import { dateParts, TIME_ZONE } from "./datas";

export type Show = CollectionEntry<"agenda">["data"] & {
  id: string;
  dia: string;
  mes: string;
  ano: string;
  diaSemana: string;
  horario: string;
  /** "Bento Gonçalves/RS" */
  cidadeUf: string;
  cancelado: boolean;
  esgotado: boolean;
};

/**
 * Shows que ainda não passaram no momento do build, ordenados por data.
 * Shows que passarem entre um deploy e outro são escondidos no navegador
 * pelo script src/scripts/agenda.ts.
 */
export async function getUpcomingShows(): Promise<Show[]> {
  // AGENDA_NOW: só para testes (simula a data do build)
  const now = process.env.AGENDA_NOW ? new Date(process.env.AGENDA_NOW) : new Date();
  const entries = await getCollection("agenda");
  return entries
    .map(({ id, data }) => ({
      ...data,
      id,
      ...dateParts(data.inicio),
      horario: data.hora ? dateParts(data.inicio).horario : "A confirmar",
      cidadeUf: `${data.cidade}/${data.uf}`,
      cancelado: data.status === "cancelado",
      esgotado: data.status === "esgotado",
    }))
    .filter((show) => show.expira > now)
    .sort((a, b) => a.inicio.getTime() - b.inicio.getTime());
}

const toCalendarStamp = (d: Date) =>
  d
    .toISOString()
    .replace(/[-:]/g, "")
    .replace(/\.\d{3}/, "");

/** Link "adicionar ao Google Agenda" para um show */
export function googleCalendarUrl(show: Show) {
  let dates: string;
  if (show.hora) {
    const end = new Date(show.inicio.getTime() + 3 * 60 * 60 * 1000);
    dates = `${toCalendarStamp(show.inicio)}/${toCalendarStamp(end)}`;
  } else {
    const day = show.data.replace(/-/g, "");
    const next = new Intl.DateTimeFormat("sv-SE", { timeZone: TIME_ZONE })
      .format(show.expira)
      .replace(/-/g, "");
    dates = `${day}/${next}`;
  }

  const params = new URLSearchParams({
    action: "TEMPLATE",
    text: `Show Rosa dos Ventos - ${show.local}`,
    dates,
    location: [show.endereco, show.cidadeUf].filter(Boolean).join(", "),
    details: show.ingressos ? `Ingressos: ${show.ingressos}` : "Show da banda Rosa dos Ventos",
    ctz: TIME_ZONE,
  });

  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}

const EVENT_STATUS = {
  confirmado: "https://schema.org/EventScheduled",
  esgotado: "https://schema.org/EventScheduled",
  cancelado: "https://schema.org/EventCancelled",
} as const;

/** Dados estruturados (schema.org/Event) de um show */
export function showJsonLd(show: Show, image: string) {
  return {
    "@context": "https://schema.org",
    "@type": "Event",
    name: `Rosa dos Ventos - ${show.local}`,
    startDate: show.hora ? `${show.data}T${show.hora}:00${offsetSuffix(show.inicio)}` : show.data,
    eventStatus: EVENT_STATUS[show.status],
    eventAttendanceMode: "https://schema.org/OfflineEventAttendanceMode",
    ...(show.observacao ? { description: show.observacao } : {}),
    image: [image],
    location: {
      "@type": "Place",
      name: show.local,
      address: {
        "@type": "PostalAddress",
        ...(show.endereco ? { streetAddress: show.endereco } : {}),
        addressLocality: show.cidade,
        addressRegion: show.uf,
        addressCountry: "BR",
      },
      ...(show.mapa ? { hasMap: show.mapa } : {}),
    },
    performer: { "@type": "MusicGroup", name: SITE_NAME, url: SITE_URL },
    organizer: { "@type": "MusicGroup", name: SITE_NAME, url: SITE_URL },
    ...(show.ingressos
      ? {
          offers: {
            "@type": "Offer",
            url: show.ingressos,
            availability: show.esgotado
              ? "https://schema.org/SoldOut"
              : "https://schema.org/InStock",
          },
        }
      : {}),
  };
}

/** Sufixo de fuso (ex.: -03:00) de um instante em São Paulo */
function offsetSuffix(instant: Date) {
  const name = new Intl.DateTimeFormat("en-US", {
    timeZone: TIME_ZONE,
    timeZoneName: "longOffset",
  })
    .formatToParts(instant)
    .find((p) => p.type === "timeZoneName")?.value;
  const offset = name?.replace("GMT", "") ?? "";
  return offset === "" ? "Z" : offset;
}
