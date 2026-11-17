import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { ArrowLeft, Cpu, Download, Play, TrendingUp } from "lucide-react";
import { Button } from "@/components/ui/button";
import { BASE_SENSOR_COUNT, TARGET_SENSOR_COUNT, checkScalability } from "@/lib/scalability";
import { download, toCSV } from "@/lib/pest-store";

export const Route = createFileRoute("/_authenticated/escalabilidade")({
  head: () => ({ meta: [
    { title: "RNF04 — Escalabilidade | PestGuard IoT" },
    { name: "description", content: "Verificação local do crescimento de 20 para 80 sensores IoT, sem mudança no formato de dados, no PestGuard IoT." },
    { property: "og:title", content: "PestGuard IoT — RNF04 Escalabilidade" },
    { property: "og:description", content: "Crescimento IoT de +300% com dados de teste isolados; capacidade de produção ainda não comprovada." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary_large_image" },
  ] }),
  component: Escalabilidade,
});

type Result = ReturnType<typeof checkScalability> & { milliseconds: number };

function Escalabilidade() {
  const [results, setResults] = useState<Result[]>([]);
  const [error, setError] = useState("");
  const run = () => {
    try {
      setError("");
      setResults([BASE_SENSOR_COUNT, TARGET_SENSOR_COUNT].map(count => {
        const start = performance.now();
        const result = checkScalability(count);
        return { ...result, milliseconds: performance.now() - start };
      }));
    } catch { setResults([]); setError("Não foi possível concluir a verificação neste aparelho."); }
  };
  const exportResults = () => download("RNF04-verificacao-LOCAL.csv", toCSV(results.map(row => ({
    origem: "TESTE LOCAL COM SENSORES FICTÍCIOS — NÃO É TESTE DE PRODUÇÃO", sensores: row.count,
    crescimento_percentual: (row.count / BASE_SENSOR_COUNT - 1) * 100, sensores_processados: row.processed,
    sensores_com_alerta: row.alerts, mesmo_formato_dados: row.sameSchema, sensores_preservados: row.preserved,
    tamanho_serializado_bytes: row.bytes, tempo_calculo_local_ms: row.milliseconds,
    verificacao_local: row.passed ? "Aprovada" : "Reprovada", capacidade_producao: "Não comprovada",
  }))));

  return <main className="mx-auto min-h-screen max-w-7xl p-4 md:p-8">
    <Button variant="ghost" asChild><Link to="/painel"><ArrowLeft /> Voltar ao Painel</Link></Button>
    <header className="mt-6 flex flex-wrap items-start justify-between gap-4 border-b pb-6">
      <div><div className="flex items-center gap-2 text-primary"><TrendingUp className="h-5 w-5" /><span className="font-mono text-xs">PestGuard IoT · RNF04</span></div>
        <h1 className="mt-2 text-2xl font-semibold">Escalabilidade IoT</h1><p className="mt-2 text-sm text-muted-foreground">+300% sensores sem alteração estrutural significativa</p></div>
      <span className="tag-warn">Produção não comprovada</span>
    </header>
    <p role="note" className="my-5 border-l-4 border-warning bg-warning/10 p-4 text-sm">Verificação no seu navegador, com sensores fictícios e o mesmo processamento usado pelo simulador IoT. Não conecta sensores reais, não mede rede ou usuários simultâneos e não altera os seus cadastros.</p>
    <section className="grid gap-6 border-b py-6 sm:grid-cols-3" aria-label="Meta de crescimento">
      {[["Base demonstrativa", "20 sensores"], ["Acréscimo de +300%", "+60 sensores"], ["Total após crescimento", "80 sensores · 4×"]].map(([label, value]) => <div key={label}><h2 className="text-sm text-muted-foreground">{label}</h2><p className="mt-3 font-mono text-xl font-semibold">{value}</p></div>)}
    </section>
    <section className="flex flex-wrap items-center justify-between gap-3 py-6">
      <Button onClick={run}><Play /> Executar verificação local</Button>
      <Button variant="outline" disabled={!results.length} onClick={exportResults}><Download /> Exportar resultados CSV</Button>
    </section>
    {error && <p role="alert" className="text-destructive">{error}</p>}
    <div role="status" className="mb-5"><span className={results.length ? results.every(row => row.passed) ? "tag-ok" : "tag-bad" : "tag-warn"}>{results.length ? results.every(row => row.passed) ? "20 → 80 sensores: verificação local aprovada" : "Verificação local reprovada" : "Verificação ainda não executada"}</span></div>
    {results.length > 0 && <section><h2 className="mb-4 flex items-center gap-2 font-semibold"><Cpu className="h-4 w-4" /> Resultados medidos neste aparelho</h2>
      <div className="overflow-x-auto"><table className="table-x"><thead><tr><th>Sensores</th><th>Processados</th><th>Com alerta</th><th>Formato de dados</th><th>Serialização</th><th>Cálculo local</th></tr></thead><tbody>{results.map(row => <tr key={row.count}><td className="font-mono">{row.count}</td><td>{row.processed} / {row.count}</td><td>{row.alerts} / {row.count}</td><td>{row.sameSchema ? "Sem alteração" : "Alterado"}</td><td>{row.preserved ? "Todos preservados" : "Falha"} · {(row.bytes / 1024).toLocaleString("pt-BR", { maximumFractionDigits: 1 })} KB</td><td className="whitespace-nowrap font-mono">{row.milliseconds.toLocaleString("pt-BR", { maximumFractionDigits: 2 })} ms</td></tr>)}</tbody></table></div>
    </section>}
    <section className="mt-8 space-y-3 border-t pt-6 text-sm"><h2 className="font-semibold">Alcance da verificação</h2>
      <p>O cadastro usa uma lista de sensores sem limite fixo. O teste percorre todos os sensores em lotes de três, gera alertas por sensor e verifica a preservação dos dados após serialização, sem mudar o formato dos registros.</p>
      <p className="text-muted-foreground">O simulador operacional amostra apenas três sensores a cada 3,5 segundos, independentemente do total. O teste força uma passagem completa; não comprova que a frequência de leitura por sensor será mantida com crescimento.</p>
      <p className="text-muted-foreground">O cálculo local exclui renderização, armazenamento real, rede e broker MQTT. O histórico de alertas permanece limitado a 300 registros e o fluxo MQTT a 40 mensagens na demonstração.</p>
      <h2 className="pt-3 font-semibold">Validação de produção pendente</h2>
      <p className="text-muted-foreground">Com o broker e o serviço reais, comparar a quantidade inicial com quatro vezes essa quantidade, mantendo a frequência e o tamanho das mensagens por sensor. Registrar perdas, atraso de alertas, uso de recursos e tempos de resposta, incluindo a meta RNF02 de ≤2s em condição normal, sem mudanças significativas na arquitetura.</p>
    </section>
  </main>;
}