import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { ArrowLeft, Download, Plug, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { API_ENDPOINTS, openApiSpec, type Endpoint } from "@/lib/compliance";
import { useLocal } from "@/lib/use-local";
import { getState, loadState } from "@/lib/pest-store";

export const Route = createFileRoute("/_authenticated/api-rest")({
  head: () => ({ meta: [
    { title: "RNF10 — API REST/JSON e OpenAPI | PestGuard IoT" },
    { name: "description", content: "Cadastre endereços da API do PestGuard IoT e baixe a descrição no padrão OpenAPI." },
    { property: "og:title", content: "PestGuard IoT — RNF10 API" },
    { property: "og:description", content: "Endereços REST/JSON e especificação OpenAPI 3.0 (demonstração)." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary_large_image" },
  ] }),
  component: Api,
});

const METODOS = ["GET", "POST", "PUT", "PATCH", "DELETE"];

function Api() {
  useEffect(() => { loadState(); }, []);
  const [eps, setEps] = useLocal<Endpoint[]>("pestguard-rnf10", [...API_ENDPOINTS]);
  const [f, setF] = useState({ metodo: "GET", caminho: "/api/v1/", descricao: "" });
  const [erro, setErro] = useState("");
  const add = (e: React.FormEvent) => {
    e.preventDefault();
    if (!/^\/api\/v1\/[a-z0-9\-/{}]+$/i.test(f.caminho) || !f.descricao.trim()) return setErro("Use um caminho como /api/v1/recurso e informe a descrição.");
    if (eps.some((x) => x.metodo === f.metodo && x.caminho === f.caminho)) return setErro("Esse endereço já existe.");
    setErro(""); setEps([...eps, { ...f, descricao: f.descricao.trim() }]); setF({ metodo: "GET", caminho: "/api/v1/", descricao: "" });
  };
  const baixar = () => {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([JSON.stringify(openApiSpec(eps), null, 2)], { type: "application/json" }));
    a.download = "openapi-SIMULACAO.json"; a.click();
  };

  return <main className="mx-auto min-h-screen max-w-6xl p-4 md:p-8">
    <Button variant="ghost" asChild><Link to="/painel"><ArrowLeft /> Voltar ao Painel</Link></Button>
    <header className="mt-6 flex flex-wrap items-start justify-between gap-4 border-b pb-6">
      <div><div className="flex items-center gap-2 text-primary"><Plug className="h-5 w-5" /><span className="font-mono text-xs">PestGuard IoT · RNF10 · Integração</span></div>
        <h1 className="mt-2 text-2xl font-semibold">API REST/JSON + OpenAPI</h1></div>
      <span className={eps.length ? "tag-ok" : "tag-bad"}>{eps.length ? "Atende (simulado)" : "Não atende"}</span>
    </header>
    <p role="note" className="my-5 border-l-4 border-warning bg-warning/10 p-4 text-sm">DEMONSTRAÇÃO: os endereços descrevem a API planejada; ela ainda não está publicada.</p>

    <form onSubmit={add} className="panel mb-6 grid gap-3 p-5 md:grid-cols-[120px_1fr_1fr_auto]">
      <select aria-label="Método" className="rounded border bg-background px-2 py-2 text-sm" value={f.metodo} onChange={(e) => setF({ ...f, metodo: e.target.value })}>{METODOS.map((m) => <option key={m}>{m}</option>)}</select>
      <input aria-label="Caminho" className="rounded border bg-background px-3 py-2 font-mono text-sm" value={f.caminho} onChange={(e) => setF({ ...f, caminho: e.target.value })} />
      <input aria-label="Descrição" placeholder="Descrição" className="rounded border bg-background px-3 py-2 text-sm" value={f.descricao} onChange={(e) => setF({ ...f, descricao: e.target.value })} />
      <Button type="submit"><Plus /> Adicionar</Button>
      {erro && <p role="alert" className="text-sm text-destructive md:col-span-4">{erro}</p>}
    </form>

    <div className="panel overflow-x-auto p-5">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2"><h2 className="font-semibold">Endereços ({eps.length})</h2>
        <Button variant="outline" onClick={() => { const s = getState(); const data = { demonstracao: true, unidade: s.unidade, exportadoEm: new Date().toISOString(), unidades: s.unidades, sensores: s.sensores, regras: s.regras, alertas: s.alertas, ocorrencias: s.ocorrencias, inspecoes: s.inspecoes, auditoria: s.auditoria }; const a = document.createElement("a"); const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: "application/json" })); a.href = url; a.download = "fluxo-integrado-SIMULACAO.json"; a.click(); URL.revokeObjectURL(url); }}><Download /> Dados integrados (JSON)</Button>
        <Button variant="outline" onClick={baixar}><Download /> Baixar OpenAPI (JSON)</Button></div>
      <table className="table-x"><tbody>{eps.map((e, i) => <tr key={e.metodo + e.caminho}>
        <td className="font-mono">{e.metodo}</td><td className="break-all font-mono">{e.caminho}</td><td>{e.descricao}</td>
        <td><button aria-label={`Excluir ${e.metodo} ${e.caminho}`} onClick={() => setEps(eps.filter((_, j) => j !== i))}><Trash2 className="h-4 w-4" /></button></td>
      </tr>)}</tbody></table>
      <p className="mt-3 text-sm text-muted-foreground">Respostas em JSON; especificação OpenAPI 3.0.3.</p>
    </div>
  </main>;
}
