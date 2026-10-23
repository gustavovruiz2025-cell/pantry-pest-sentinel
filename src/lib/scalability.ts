import { simulateIoTCycle, type Sensor, type State } from "./pest-store";

export const SENSOR_GROWTH_PERCENT = 300;
export const BASE_SENSOR_COUNT = 20;
export const TARGET_SENSOR_COUNT = BASE_SENSOR_COUNT * (1 + SENSOR_GROWTH_PERCENT / 100);

export function scalabilityFixture(count: number): State {
  if (!Number.isInteger(count) || count < 1 || count > 10000) throw new Error("Quantidade inválida");
  const sensores: Sensor[] = Array.from({ length: count }, (_, i) => ({
    id: `TEST-${i + 1}`, nome: `Sensor de teste ${i + 1}`, area: "Área de teste",
    tipo: "Armadilha luminosa", x: 10 + (i % 10) * 8, y: 10 + (Math.floor(i / 10) % 10) * 8,
    bateria: 100, online: true, contagem: 8, temperatura: 24, umidade: 60, ultimaLeitura: 0,
  }));
  return { unidades: [{ nome: "Teste isolado", areas: ["Área de teste"] }], unidade: "Teste isolado",
    areas: ["Área de teste"], sensores, regras: [{ id: "teste", tipo: "Armadilha luminosa", limiar: 8, severidade: "media", ativa: true }],
    alertas: [], ocorrencias: [], inspecoes: [], auditoria: [], usuarios: [], usuarioAtual: "", offline: false, mqtt: [], simulando: true };
}

export function checkScalability(count: number) {
  const initial = scalabilityFixture(count);
  let result = initial;
  for (let offset = 0; offset < count; offset += 3) {
    let pick = 0;
    result = simulateIoTCycle(result, 1 + offset, () => pick < 3 ? ((offset + pick++) % count + 0.5) / count : 0.5);
  }
  const encoded = JSON.stringify(result);
  const restored: State = JSON.parse(encoded);
  const processed = restored.sensores.filter(sensor => sensor.ultimaLeitura > 0).length;
  const alerts = new Set(restored.alertas.map(alert => alert.sensorId)).size;
  const sameSchema = restored.sensores.every(sensor => Object.keys(sensor).sort().join() === Object.keys(initial.sensores[0] ?? {}).sort().join());
  return { count, processed, alerts, bytes: new TextEncoder().encode(encoded).length, sameSchema,
    preserved: restored.sensores.length === count && new Set(restored.sensores.map(sensor => sensor.id)).size === count,
    passed: processed === count && alerts === count && sameSchema && restored.sensores.length === count };
}