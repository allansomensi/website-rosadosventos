/** Fuso horário de todos os shows */
export const TIME_ZONE = "America/Sao_Paulo";

/** Diferença (ms) entre o horário local do fuso e o UTC num dado instante */
function offsetAt(instant: number): number {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: TIME_ZONE,
    hourCycle: "h23",
    year: "numeric",
    month: "numeric",
    day: "numeric",
    hour: "numeric",
    minute: "numeric",
    second: "numeric",
  }).formatToParts(instant);
  const get = (type: Intl.DateTimeFormatPartTypes) =>
    Number(parts.find((p) => p.type === type)?.value);
  const asUtc = Date.UTC(
    get("year"),
    get("month") - 1,
    get("day"),
    get("hour"),
    get("minute"),
    get("second"),
  );
  return asUtc - instant;
}

/** Converte data/hora "de parede" em São Paulo para um instante (Date) */
export function zonedDate(year: number, month: number, day: number, hour = 0, minute = 0): Date {
  const wall = Date.UTC(year, month - 1, day, hour, minute);
  let instant = wall - offsetAt(wall);
  // Segunda passada cobre mudanças de offset (horário de verão)
  instant = wall - offsetAt(instant);
  return new Date(instant);
}

const capitalize = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

function format(date: Date, options: Intl.DateTimeFormatOptions) {
  return new Intl.DateTimeFormat("pt-BR", {
    timeZone: TIME_ZONE,
    ...options,
  }).format(date);
}

/** Partes da data já no formato exibido no site */
export function dateParts(date: Date) {
  return {
    dia: format(date, { day: "2-digit" }),
    mes: capitalize(format(date, { month: "short" }).replace(".", "")),
    ano: format(date, { year: "numeric" }),
    diaSemana: capitalize(format(date, { weekday: "long" }).replace("-feira", "")),
    horario: format(date, { hour: "2-digit", minute: "2-digit" }),
  };
}
