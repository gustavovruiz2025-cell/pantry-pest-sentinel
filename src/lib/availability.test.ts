import { describe, expect, it } from "vitest";
import { availabilitySummary, DOWNTIME_LIMIT_MINUTES, PERIOD_MINUTES, simulatedHistory } from "./availability";

describe("RNF01 — disponibilidade mínima de 99,5% em 30 dias", () => {
  it("define 30 dias como 43.200 minutos e limita a interrupção a 216 minutos", () => {
    expect(PERIOD_MINUTES).toBe(43200);
    expect(DOWNTIME_LIMIT_MINUTES).toBe(216);
  });
  it("aceita exatamente 99,5% incluindo o limite de 3h36min", () => {
    expect(availabilitySummary(216).percent).toBe(99.5);
    expect(availabilitySummary(216).compliant).toBe(true);
  });
  it("reprova uma interrupção acima de 3h36min", () => {
    expect(availabilitySummary(217).compliant).toBe(false);
    expect(availabilitySummary(217).percent).toBeLessThan(99.5);
  });
  it("gera exatamente 30 dias e totaliza as interrupções do cenário limite", () => {
    const history = simulatedHistory("2026-09-21", "limite");
    expect(history).toHaveLength(30);
    expect(history.at(-1)?.date).toBe("2026-10-20");
    expect(history.reduce((sum, day) => sum + day.downtime, 0)).toBe(216);
  });
});