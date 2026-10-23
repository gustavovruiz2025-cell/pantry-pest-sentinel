import { describe, expect, it } from "vitest";
import { BASE_SENSOR_COUNT, TARGET_SENSOR_COUNT, SENSOR_GROWTH_PERCENT, checkScalability, scalabilityFixture } from "./scalability";
import { simulateIoTCycle } from "./pest-store";

describe("RNF04 — crescimento IoT de +300% sem mudança de estrutura", () => {
  it("cresce de 20 para 80 sensores e conserva processamento, alertas e estrutura", () => {
    expect(BASE_SENSOR_COUNT).toBe(20);
    expect(SENSOR_GROWTH_PERCENT).toBe(300);
    expect(TARGET_SENSOR_COUNT).toBe(80);
    expect(checkScalability(80)).toMatchObject({ count: 80, processed: 80, alerts: 80, sameSchema: true, preserved: true, passed: true });
    expect(checkScalability(20).passed).toBe(true);
  });
  it("não altera a entrada nem perde sensores durante o ciclo compartilhado", () => {
    const initial = scalabilityFixture(80);
    const before = JSON.stringify(initial);
    const result = simulateIoTCycle(initial, 1, () => 0.5);
    expect(JSON.stringify(initial)).toBe(before);
    expect(result.sensores).toHaveLength(80);
    expect(result.mqtt).toHaveLength(3);
  });
});