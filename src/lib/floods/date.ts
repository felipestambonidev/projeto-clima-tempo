export function todayInSaoPaulo(): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo" }).format(new Date());
}

/** Aceita "AAAA-MM-DD" até o dia de hoje; qualquer outra coisa vira hoje. */
export function parseReportDate(value: string | undefined): string {
  const today = todayInSaoPaulo();
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value) || Number.isNaN(Date.parse(value))) return today;
  return value > today ? today : value;
}

export function formatDate(date: string): string {
  const [year, month, day] = date.split("-");
  return `${day}/${month}/${year}`;
}
