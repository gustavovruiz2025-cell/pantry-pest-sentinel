import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { ArrowLeft, Link2, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { chainLogs, verifyChain } from "@/lib/compliance";
import { useLocal } from "@/lib/use-local";
import { loadState, useStore } from "@/lib/pest-store";

export const Route = createFileRoute("/_authenticated/logs-imutaveis")({
  head: () => ({ meta: [
    { title: "RNF07 — Logs imutáveis | PestGuard IoT" },
    { name: "description", content: "Registre ações e veja cada log ligado ao anterior por um código, com detecção de adulteração." },
    { property: "og:title", content: "PestGuard IoT — RNF07 Logs imutáveis" },
    { property: "og:description", content: "Corrente de registros com detecção de adulteração (demonstração)." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary_large_image" },
  ] }),
  component: Logs,
});

type Row = { ts: number; usuario: string; acao: string };
const SEED: Row[] = [
  { ts: 1762084800000, usuario: "Ana Ribeiro", acao: "Ocorrência OC-0001 atribuída" },
  { ts: 1762088400000, usuario: "Sistema IoT", acao: "Alerta A-1003 gerado (P007)" },
  { ts: 1762092000000, usuario: "Carlos Souza", acao: "Inspeção IN-002 registrada" },
];

function Logs() {
  const [rows, setRows] = useLocal<Row[]>("pestguard-rnf07", SEED);
  const operational = useStore(s => s.auditoria);
  useEffect(() => { loadState(); }, []);
  const [tampered, setTampered] = useState<number | null>(null);
  const [f, setF] = useState({ usuario: "", acao: "" });
  const chain = useMemo(() => {
    const all = [...rows, ...operational].sort((a, b) => a.ts - b.ts);
    const c = chainLogs(all);
    const entry = tampered === null ? undefined : c[tampered];
    if (entry && tampered !== null) c[tampered] = { ...entry, acao: entry.acao + " (ALTERADO)" };
    return { c, r: verifyChain(c) };
  }, [rows, operational, tampered]);

  const add = (e: React.FormEvent) => {
    e.preventDefault();
    if (!f.usuario.trim() || !f.acao.trim()) return;
    setRows([...rows, { ts: Date.now(), usuario: f.usuario.trim(), acao: f.acao.trim() }]);
    setF({ usuario: f.usuario, acao: "" });
  };

  return <main className="mx-auto min-h-screen max-w-6xl p-4 md:p-8">
    <Button variant="ghost" asChild><Link to="/painel"><ArrowLeft /> Voltar ao Painel</Link></Button>
    <header className="mt-6 flex flex-wrap items-start justify-between gap-4 border-b pb-6">
      <div><div className="flex items-center gap-2 text-primary"><Link2 className="h-5 w-5" /><span className="font-mono text-xs">PestGuard IoT · RNF07 · Auditoria</span></div>
        <h1 className="mt-2 text-2xl font-semibold">Logs imutáveis</h1>
        <p className="text-sm text-muted-foreground">Cada registro guarda o código do anterior; qualquer alteração quebra a corrente.</p></div>
      <span className={chain.r.ok ? "tag-ok" : "tag-bad"}>{chain.r.ok ? "Atende (simulado)" : "Não atende"}</span>
    </header>
    <p role="note" className="my-5 border-l-4 border-warning bg-warning/10 p-4 text-sm">DEMONSTRAÇÃO: inclui a trilha operacional deste aparelho e registros de exemplo. A corrente é recalculada para demonstração; não comprova imutabilidade em produção.</p>

    <form onSubmit={add} className="panel mb-6 grid gap-3 p-5 md:grid-cols-[200px_1fr_auto]">
      <input className="rounded border bg-background px-3 py-2 text-sm" placeholder="Usuário" value={f.usuario} onChange={(e) => setF({ ...f, usuario: e.target.value })} />
      <input className="rounded border bg-background px-3 py-2 text-sm" placeholder="Ação (ex.: Inspeção registrada)" value={f.acao} onChange={(e) => setF({ ...f, acao: e.target.value })} />
      <Button type="submit"><Plus /> Registrar</Button>
    </form>

    <div className="panel overflow-x-auto p-5">
      <table className="table-x"><thead><tr><th>#</th><th>Usuário</th><th>Ação</th><th>Código anterior</th><th>Código</th><th></th></tr></thead>
        <tbody>{chain.c.map((r, i) => <tr key={i} className={chain.r.brokenAt === i ? "text-destructive" : ""}>
          <td>{i + 1}</td><td>{r.usuario}</td><td>{r.acao}</td><td className="font-mono text-xs">{r.prev}</td><td className="font-mono text-xs">{r.hash}</td>
          <td><Button size="sm" variant="outline" onClick={() => setTampered(tampered === i ? null : i)}>{tampered === i ? "Restaurar" : "Simular adulteração"}</Button></td>
        </tr>)}</tbody></table>
      {!chain.r.ok && <p role="alert" className="mt-3 text-destructive">Adulteração detectada no registro {chain.r.brokenAt + 1}.</p>}
    </div>
  </main>;
}
