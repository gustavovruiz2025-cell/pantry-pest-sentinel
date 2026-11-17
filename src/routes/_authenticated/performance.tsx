import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { ArrowLeft, Download, Gauge, Network, Users, Database } from "lucide-react";
import { Button } from "@/components/ui/button";
import { performanceResults, performanceScenarios, performanceSummary, type PerformanceScenario } from "@/lib/performance";
import { download, toCSV } from "@/lib/pest-store";

export const Route = createFileRoute("/_authenticated/performance")({
  head: () => ({ meta: [
    { title: "RNF02 — Performance | PestGuard IoT" },
    { name: "description", content: "Cenários fictícios de desempenho do PestGuard IoT com rede, volume de dados e usuários simultâneos e meta de resposta de até dois segundos." },
    { property: "og:title", content: "PestGuard IoT — RNF02 Performance" },
    { property: "og:description", content: "Simulação de tempo de resposta em operação normal, pico de acesso e rede degradada; não é medição de produção." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary_large_image" },
  ] }),
  component: Performance,
});

const seconds = (ms: number) => `${(ms / 1000).toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} s`;
const number = (value: number) => value.toLocaleString("pt-BR");

function Performance() {
  const [scenario, setScenario] = useState<PerformanceScenario>("normal");
  const conditions = performanceScenarios[scenario];
  const rows = performanceResults(scenario);
  const summary = performanceSummary(scenario);
  const exportResults = () => download("RNF02-performance-SIMULADA.csv", toCSV(rows.map(row => ({
    origem: "SIMULAÇÃO FICTÍCIA — NÃO É MEDIÇÃO DE PRODUÇÃO", cenario: conditions.label,
    rede: conditions.network, banda_mbps: conditions.bandwidth, latencia_ms: conditions.latency,
    usuarios_simultaneos: conditions.users, sensores: conditions.sensors, registros_historicos: conditions.records,
    operacao: row.operation, tempo_resposta_ms: row.milliseconds, limite_ms: 2000,
    resultado_simulado: row.compliant ? "Dentro do limite" : "Acima do limite",
  }))));

  return <main className="mx-auto min-h-screen max-w-7xl p-4 md:p-8">
    <Button variant="ghost" asChild><Link to="/painel"><ArrowLeft /> Voltar ao Painel</Link></Button>
    <header className="mt-6 flex flex-wrap items-start justify-between gap-4 border-b pb-6">
      <div><div className="flex items-center gap-2 text-primary"><Gauge className="h-5 w-5" /><span className="font-mono text-xs">PestGuard IoT · RNF02</span></div>
        <h1 className="mt-2 text-2xl font-semibold">Performance do sistema</h1>
        <p className="mt-2 text-sm text-muted-foreground">Tempo de resposta ≤2s em condição normal</p>
      </div><span className="tag-warn">Ambiente simulado</span>
    </header>
    <p role="note" className="my-5 border-l-4 border-warning bg-warning/10 p-4 text-sm">Simulação fictícia de condições de produção. Rede, carga e tempos são exemplos hipotéticos, não dados da sua organização. Nenhum usuário simultâneo real ou teste de carga é executado; os resultados não comprovam o RNF02 em produção.</p>
    <section className="flex flex-wrap items-end justify-between gap-4 border-b pb-6">
      <label className="text-sm">Cenário<select aria-label="Cenário de performance" className="field mt-1" value={scenario} onChange={e => { const value = e.target.value; if (value === "normal" || value === "pico" || value === "rede") setScenario(value); }}>
        {Object.entries(performanceScenarios).map(([key, item]) => <option key={key} value={key}>{item.label}</option>)}
      </select></label>
      <Button variant="outline" onClick={exportResults}><Download /> Exportar resultados CSV</Button>
    </section>
    <section className="grid gap-6 border-b py-6 md:grid-cols-3" aria-label="Condições simuladas">
      <div><h2 className="flex items-center gap-2 font-semibold"><Network className="h-4 w-4" /> Rede</h2><p className="mt-3 text-sm">{conditions.network}</p><p className="mt-1 font-mono text-sm">{conditions.bandwidth} Mbps · latência {conditions.latency} ms</p></div>
      <div><h2 className="flex items-center gap-2 font-semibold"><Users className="h-4 w-4" /> Acessos simultâneos</h2><p className="mt-3 font-mono text-xl">{conditions.users} usuários</p><p className="mt-1 text-xs text-muted-foreground">{conditions.description}</p></div>
      <div><h2 className="flex items-center gap-2 font-semibold"><Database className="h-4 w-4" /> Volume de dados</h2><p className="mt-3 text-sm">{number(conditions.sensors)} sensores · {number(conditions.records)} registros históricos</p><p className="mt-1 text-xs text-muted-foreground">Não adicionados aos dados do aplicativo</p></div>
    </section>
    <div className="my-6 flex flex-wrap items-center justify-between gap-3"><h2 className="font-semibold">Resultados hipotéticos · {conditions.label}</h2>
      <span role="status" className={summary.compliant ? "tag-ok" : "tag-bad"}>{summary.compliant ? "RNF02 atendido na simulação normal" : "Limite de 2s excedido neste cenário"}</span>
    </div>
    <section className="grid gap-4 sm:grid-cols-3" aria-label="Indicadores simulados">
      {[["Tempo médio simulado", seconds(summary.average)], ["Maior tempo simulado", seconds(summary.maximum)], ["Operações dentro de 2s", `${summary.passed} / ${summary.total}`]].map(([label, value]) => <article key={label} className="panel p-4"><h3 className="text-sm text-muted-foreground">{label}</h3><p className="mt-3 font-mono text-2xl font-semibold">{value}</p></article>)}
    </section>
    <section className="mt-8"><h2 className="mb-4 font-semibold">Tempo por operação · valores fictícios</h2><div className="overflow-x-auto"><table className="table-x"><thead><tr><th>Operação</th><th>Resposta simulada</th><th>Limite</th><th>Resultado simulado</th></tr></thead><tbody>{rows.map(row => <tr key={row.operation}><td>{row.operation}</td><td className="whitespace-nowrap font-mono">{seconds(row.milliseconds)}</td><td className="whitespace-nowrap font-mono">2,00 s</td><td><span className={row.compliant ? "tag-ok" : "tag-bad"}>{row.compliant ? "Dentro do limite" : "Acima do limite"}</span></td></tr>)}</tbody></table></div></section>
    <footer className="mt-8 space-y-3 border-t pt-4 text-sm text-muted-foreground">
      <p>Critério da simulação: todas as operações devem responder em até 2s; a média sozinha não determina aprovação. Pico de acesso e rede degradada são cenários de estresse, fora da condição normal proposta.</p>
      <p>Valores escolhidos para ilustrar cenários, sem modelo de capacidade calibrado. Tempo considerado: da solicitação ao resultado visível, incluindo a rede.</p>
      <p>Validação real pendente: confirmar a rede, o volume e os acessos típicos da organização; testar o serviço publicado e registrar tempos, erros e percentis por operação.</p>
    </footer>
  </main>;
}