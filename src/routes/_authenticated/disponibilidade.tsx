import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { Activity, ArrowLeft, Download, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { availabilitySummary, durationLabel, simulatedHistory, type Scenario } from "@/lib/availability";
import { download, toCSV } from "@/lib/pest-store";

export const Route = createFileRoute("/_authenticated/disponibilidade")({
  head: () => ({ meta: [
    { title: "RNF01 — Disponibilidade | PestGuard IoT" },
    { name: "description", content: "Simulação de disponibilidade do PestGuard IoT em 30 dias, com meta de 99,5% e histórico fictício de interrupções." },
    { property: "og:title", content: "PestGuard IoT — RNF01 Disponibilidade" },
    { property: "og:description", content: "Cenários simulados de disponibilidade em 30 dias e limite de 3h36min de indisponibilidade." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary_large_image" },
  ] }),
  component: Disponibilidade,
});

function displayDate(date: string) { return date.split("-").reverse().join("/"); }

function Disponibilidade() {
  const [start, setStart] = useState("2026-09-21");
  const [scenario, setScenario] = useState<Scenario>("regular");
  const history = simulatedHistory(start, scenario);
  const summary = availabilitySummary(history.reduce((sum, day) => sum + day.downtime, 0));
  const last = history.at(-1);
  const exportHistory = () => download("RNF01-historico-SIMULADO.csv", toCSV(history.map(day => ({
    origem: "SIMULAÇÃO FICTÍCIA — NÃO É HISTÓRICO DE PRODUÇÃO", data: day.date,
    indisponibilidade_minutos: day.downtime, disponibilidade_percentual: day.percent.toFixed(4), evento: day.cause,
    meta_periodo_percentual: 99.5, periodo_dias: 30,
  }))));

  return <main className="mx-auto min-h-screen max-w-7xl p-4 md:p-8">
    <Button variant="ghost" asChild><Link to="/painel"><ArrowLeft /> Voltar ao Painel</Link></Button>
    <header className="mt-6 flex flex-wrap items-start justify-between gap-4 border-b pb-6">
      <div><div className="flex items-center gap-2 text-primary"><Activity className="h-5 w-5" /><span className="font-mono text-xs">PestGuard IoT · RNF01 · MUST</span></div>
        <h1 className="mt-2 text-2xl font-semibold">Disponibilidade do sistema</h1>
        <p className="mt-2 text-sm text-muted-foreground">Meta ≥99,5% · Janela de 30 dias · Limite de interrupção: 3h36min</p>
      </div><span className="tag-warn">Ambiente simulado</span>
    </header>
    <p role="note" className="my-5 border-l-4 border-warning bg-warning/10 p-4 text-sm">Histórico fictício de um cenário de produção. Os registros não representam medições reais e não comprovam a disponibilidade do serviço publicado.</p>
    <section className="flex flex-wrap items-end gap-4 border-b pb-6">
      <label className="text-sm">Início do período (UTC)<input type="date" aria-label="Início do período" className="field mt-1" value={start} min="2000-01-01" max="2099-11-30" onChange={e => { if (/^\d{4}-\d{2}-\d{2}$/.test(e.target.value)) setStart(e.target.value); }} /></label>
      <label className="text-sm">Cenário<select aria-label="Cenário" className="field mt-1" value={scenario} onChange={e => { const value = e.target.value; if (value === "regular" || value === "limite" || value === "excedido") setScenario(value); }}>
        <option value="regular">Operação regular — 2h00min</option><option value="limite">No limite — 3h36min</option><option value="excedido">Meta descumprida — 5h00min</option>
      </select></label>
      <Button variant="outline" onClick={exportHistory}><Download /> Exportar histórico CSV</Button>
    </section>
    <div className="my-6 flex flex-wrap items-center justify-between gap-3"><h2 className="font-semibold">{displayDate(start)} a {last ? displayDate(last.date) : ""} · 30 dias</h2>
      <span className={summary.compliant ? "tag-ok" : "tag-bad"}><ShieldCheck className="h-4 w-4" />{summary.compliant ? "RNF01 atendido na simulação" : "RNF01 não atendido na simulação"}</span>
    </div>
    <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4" aria-label="Indicadores do período">
      {[
        ["Disponibilidade", `${summary.percent.toLocaleString("pt-BR", { minimumFractionDigits: 4, maximumFractionDigits: 4 })}%`, "Meta: ≥99,5%"],
        ["Indisponibilidade", durationLabel(summary.downtime), "Limite: 3h36min (216 minutos)"],
        [summary.remaining >= 0 ? "Saldo de interrupção" : "Limite excedido em", durationLabel(summary.remaining), "Todos os incidentes entram no cálculo"],
        ["Interrupções simuladas", "3", "30 dias · 43.200 minutos observados"],
      ].map(([label, value, detail]) => <article key={label} className="panel p-4"><h3 className="text-sm text-muted-foreground">{label}</h3><p className="my-3 font-mono text-2xl font-semibold">{value}</p><p className="text-xs text-muted-foreground">{detail}</p></article>)}
    </section>
    <section className="mt-8 border-y py-6"><h2 className="font-semibold">Linha do tempo · simulação diária</h2>
      <div className="mt-4 grid grid-cols-10 gap-2 sm:grid-cols-15 lg:grid-cols-30">{history.map(day => <div key={day.date} title={`${displayDate(day.date)} · ${durationLabel(day.downtime)} de interrupção`} className={`flex h-12 items-center justify-center rounded text-xs font-mono ${day.downtime ? "bg-warning/25 text-accent-foreground" : "bg-success/20 text-foreground"}`}>{day.date.slice(-2)}</div>)}</div>
      <div className="mt-3 flex gap-4 text-xs"><span className="text-success">● Sem interrupções</span><span className="text-accent-foreground">● Com interrupções</span></div>
    </section>
    <section className="mt-8"><h2 className="mb-4 font-semibold">Histórico diário de disponibilidade · dados fictícios</h2>
      <div className="overflow-x-auto"><table className="table-x"><thead><tr><th>Data (UTC)</th><th>Disponibilidade diária</th><th>Interrupção</th><th>Evento simulado</th></tr></thead><tbody>{history.map(day => <tr key={day.date}><td className="whitespace-nowrap font-mono">{displayDate(day.date)}</td><td>{day.percent.toLocaleString("pt-BR", { minimumFractionDigits: 4, maximumFractionDigits: 4 })}%</td><td className="whitespace-nowrap">{durationLabel(day.downtime)}</td><td>{day.cause}</td></tr>)}</tbody></table></div>
    </section>
    <footer className="mt-6 border-t pt-4 text-sm text-muted-foreground"><p>Cálculo: (43.200 − minutos indisponíveis) ÷ 43.200 × 100. A meta é avaliada no período completo, não em cada dia.</p><p className="mt-2">Validação em produção: pendente de monitoramento externo contínuo e registros reais de interrupção e recuperação.</p></footer>
  </main>;
}