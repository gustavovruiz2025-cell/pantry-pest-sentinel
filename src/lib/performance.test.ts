import { describe, expect, it } from "vitest";
import { meetsResponseLimit, performanceSummary, RESPONSE_LIMIT_MS } from "./performance";

describe("RNF02 — tempo de resposta ≤2s em condição normal", () => {
  it("aceita dois segundos inclusive e reprova qualquer tempo acima", () => {
    expect(RESPONSE_LIMIT_MS).toBe(2000);
    expect(meetsResponseLimit(2000)).toBe(true);
    expect(meetsResponseLimit(2001)).toBe(false);
  });
  it("não aceita tempos inválidos como resposta conforme", () => {
    expect(meetsResponseLimit(-1)).toBe(false);
    expect(meetsResponseLimit(NaN)).toBe(false);
  });
  it("mantém todas as operações normais simuladas abaixo de dois segundos", () => {
    expect(performanceSummary("normal").maximum).toBe(1350);
    expect(performanceSummary("normal").compliant).toBe(true);
  });
  it("não aprova o cenário por média quando uma operação excede dois segundos", () => {
    expect(performanceSummary("pico").compliant).toBe(false);
    expect(performanceSummary("rede").compliant).toBe(false);
  });
});