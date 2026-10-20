export const RESPONSE_LIMIT_MS = 2000;
export type PerformanceScenario = "normal" | "pico" | "rede";
export const performanceScenarios = {
  normal: { label: "Operação normal", network: "Fibra / Wi-Fi corporativo", bandwidth: 100, latency: 40, users: 20, sensors: 200, records: 100000, description: "Carga de referência hipotética" },
  pico: { label: "Pico de acesso", network: "Fibra / Wi-Fi corporativo", bandwidth: 100, latency: 40, users: 100, sensors: 1000, records: 1000000, description: "Estresse hipotético, fora da condição normal" },
  rede: { label: "Rede degradada", network: "Conexão móvel instável", bandwidth: 5, latency: 350, users: 20, sensors: 200, records: 100000, description: "Conectividade hipotética, fora da condição normal" },
} as const;

const operations = [
  { name: "Abrir Painel", normal: 650, pico: 1850, rede: 2350 },
  { name: "Consultar alertas", normal: 420, pico: 1380, rede: 1820 },
  { name: "Salvar inspeção", normal: 780, pico: 2250, rede: 2780 },
  { name: "Consultar ocorrências", normal: 560, pico: 1750, rede: 2160 },
  { name: "Filtrar relatório de 30 dias", normal: 1350, pico: 3600, rede: 4250 },
];

export function meetsResponseLimit(milliseconds: number) {
  return Number.isFinite(milliseconds) && milliseconds >= 0 && milliseconds <= RESPONSE_LIMIT_MS;
}

export function performanceResults(scenario: PerformanceScenario) {
  return operations.map(operation => ({ operation: operation.name, milliseconds: operation[scenario], compliant: meetsResponseLimit(operation[scenario]) }));
}

export function performanceSummary(scenario: PerformanceScenario) {
  const results = performanceResults(scenario);
  return {
    average: results.reduce((total, row) => total + row.milliseconds, 0) / results.length,
    maximum: Math.max(...results.map(row => row.milliseconds)),
    passed: results.filter(row => row.compliant).length,
    total: results.length,
    compliant: results.every(row => row.compliant),
  };
}