import type { Decision, ImpactLevel } from "../models";
export const money = (value: number) =>
  new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(
    value,
  );
export const number = (value: number) =>
  new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 2 }).format(value);
export const date = (value: string) =>
  new Intl.DateTimeFormat("pt-BR").format(
    new Date(value.length === 10 ? value + "T12:00:00" : value),
  );
export const impacts: Record<ImpactLevel, string> = {
  Low: "Baixo",
  Moderate: "Moderado",
  High: "Alto",
  VeryHigh: "Muito alto",
};
export const decisions: Record<Decision, string> = {
  Pending: "A decidir",
  Purchased: "Compra confirmada",
  Cancelled: "Compra dispensada",
  CoolingDown: "Esperando",
};
export const remaining = (until: string, now: number) => {
  const minutes = Math.max(
    0,
    Math.ceil((new Date(until).getTime() - now) / 60000),
  );
  const hours = Math.floor(minutes / 60),
    days = Math.floor(hours / 24);
  return days > 0
    ? days + (days === 1 ? " dia e " : " dias e ") + (hours % 24) + " horas"
    : hours > 0
      ? hours + " horas e " + (minutes % 60) + " minutos"
      : minutes + " minutos";
};
