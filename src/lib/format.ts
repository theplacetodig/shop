export const eur = (n: number | string | null | undefined) =>
  new Intl.NumberFormat("fr-FR", { style: "currency", currency: "EUR" }).format(Number(n ?? 0));
export const sum = <T,>(rows: T[], f: (r: T) => number | string | null) =>
  Math.round(rows.reduce((a, r) => a + Number(f(r) ?? 0), 0) * 100) / 100;
