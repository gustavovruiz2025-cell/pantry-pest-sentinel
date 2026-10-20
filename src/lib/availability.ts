export const PERIOD_DAYS = 30;
export const TARGET_PERCENT = 99.5;
export const PERIOD_MINUTES = PERIOD_DAYS * 24 * 60;
export const DOWNTIME_LIMIT_MINUTES = 216;

export type Scenario = "regular" | "limite" | "excedido";
export function availabilitySummary(downtime: number) {
  const minutes = Math.max(0, Math.min(PERIOD_MINUTES, downtime));
  return {
    downtime: minutes,
    uptime: PERIOD_MINUTES - minutes,
    percent: (PERIOD_MINUTES - minutes) / PERIOD_MINUTES * 100,
    remaining: DOWNTIME_LIMIT_MINUTES - minutes,
    compliant: minutes <= DOWNTIME_LIMIT_MINUTES,
  };
}

export function simulatedHistory(start: string, scenario: Scenario) {
  const durations = scenario === "regular" ? [20, 35, 65] : scenario === "limite" ? [40, 76, 100] : [60, 100, 140];
  const incidentDays = [4, 13, 24];
  const causes = ["Falha de conectividade", "Interrupção do serviço", "Manutenção com interrupção"];
  const startTime = Date.parse(`${start}T00:00:00Z`);
  return Array.from({ length: PERIOD_DAYS }, (_, index) => {
    const incident = incidentDays.indexOf(index);
    const downtime = incident < 0 ? 0 : durations[incident] ?? 0;
    return {
      date: new Date(startTime + index * 86_400_000).toISOString().slice(0, 10),
      downtime,
      percent: (1440 - downtime) / 1440 * 100,
      cause: incident < 0 ? "Sem interrupções" : causes[incident] ?? "Interrupção",
    };
  });
}

export function durationLabel(minutes: number) {
  return `${Math.floor(Math.abs(minutes) / 60)}h${String(Math.abs(minutes) % 60).padStart(2, "0")}min`;
}