import { useState } from "react";
import { toast } from "sonner";
import { Building2, Check, Pencil, Plus, Trash2, X } from "lucide-react";
import { actions, can, useStore } from "@/lib/pest-store";

function result(msg: string | void, ok: string) {
  if (msg) toast.error(msg); else toast.success(ok);
  return !msg;
}

function EditableRow({ value, onSave, onDelete, disabled, badge }: { value: string; onSave: (v: string) => boolean; onDelete: () => void; disabled: boolean; badge?: React.ReactNode }) {
  const [edit, setEdit] = useState(false);
  const [v, setV] = useState(value);
  if (edit) return (
    <form className="flex items-center gap-2" onSubmit={(e) => { e.preventDefault(); const t = v.trim(); if (!t) return; if (t === value || onSave(t)) setEdit(false); }}>
      <input className="field py-1.5" value={v} onChange={(e) => setV(e.target.value)} autoFocus aria-label="Novo nome" />
      <button className="btn-primary px-2 py-1.5" aria-label="Salvar"><Check className="h-4 w-4" /></button>
      <button type="button" className="btn-ghost px-2 py-1.5" onClick={() => { setV(value); setEdit(false); }} aria-label="Cancelar"><X className="h-4 w-4" /></button>
    </form>
  );
  return (
    <div className="flex items-center gap-2">
      <span className="flex-1 truncate">{value}</span>{badge}
      {!disabled && <>
        <button className="btn-ghost px-2 py-1" onClick={() => setEdit(true)} title="Renomear"><Pencil className="h-3.5 w-3.5" /></button>
        <button className="btn-ghost px-2 py-1 text-destructive" onClick={() => { if (confirm(`Excluir "${value}"?`)) onDelete(); }} title="Excluir"><Trash2 className="h-3.5 w-3.5" /></button>
      </>}
    </div>
  );
}

function AddForm({ placeholder, onAdd, disabled }: { placeholder: string; onAdd: (v: string) => boolean; disabled: boolean }) {
  const [v, setV] = useState("");
  if (disabled) return null;
  return (
    <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); const t = v.trim(); if (t && onAdd(t)) setV(""); }}>
      <input className="field" placeholder={placeholder} value={v} onChange={(e) => setV(e.target.value)} />
      <button className="btn-accent whitespace-nowrap" disabled={!v.trim()}><Plus className="h-4 w-4" /> Adicionar</button>
    </form>
  );
}

export function Unidades() {
  const s = useStore((x) => x);
  const admin = can("unidades", s);
  const [sel, setSel] = useState(s.unidade);
  const unidade = s.unidades.find((u) => u.nome === sel) ?? s.unidades.find((u) => u.nome === s.unidade)!;
  const sensoresPorArea = (a: string) => (unidade.nome === s.unidade ? s.sensores.filter((x) => x.area === a).length : 0);

  return (
    <div className="space-y-4">
      {!admin && <div className="panel p-3 text-sm text-muted-foreground">Somente o perfil <b>Administrador</b> pode adicionar, renomear ou excluir. Troque o usuário no topo para "Admin TI".</div>}
      <div className="grid gap-4 lg:grid-cols-2">
        <section className="panel space-y-3 p-4">
          <div className="panel-title">Unidades ({s.unidades.length})</div>
          <AddForm placeholder="Nome da nova unidade (ex.: CD Campinas)" disabled={!admin} onAdd={(v) => result(actions.addUnidade(v), `Unidade ${v} cadastrada`)} />
          <ul className="divide-y">
            {s.unidades.map((u) => (
              <li key={u.nome} className={`py-2 ${u.nome === unidade.nome ? "bg-muted/50" : ""} -mx-2 rounded px-2`}>
                <div className="flex items-center gap-2">
                  <button className="text-muted-foreground" onClick={() => setSel(u.nome)} title="Ver áreas"><Building2 className="h-4 w-4" /></button>
                  <div className="flex-1 cursor-pointer" onClick={() => setSel(u.nome)}>
                    <EditableRow value={u.nome} disabled={!admin}
                      badge={<span className="font-mono text-[11px] text-muted-foreground">{u.areas.length} área(s)</span>}
                      onSave={(v) => { const ok = result(actions.renomearUnidade(u.nome, v), "Unidade renomeada"); if (ok && sel === u.nome) setSel(v); return ok; }}
                      onDelete={() => result(actions.removerUnidade(u.nome), "Unidade excluída")} />
                  </div>
                </div>
                <div className="mt-1 pl-6">
                  {u.nome === s.unidade ? <span className="tag-ok">unidade ativa</span>
                    : <button className="text-xs text-primary underline" onClick={() => { actions.selecionarUnidade(u.nome); toast.success(`Unidade ativa: ${u.nome}`); }}>Tornar ativa</button>}
                </div>
              </li>
            ))}
          </ul>
        </section>

        <section className="panel space-y-3 p-4">
          <div className="panel-title">Áreas de {unidade.nome} ({unidade.areas.length})</div>
          <AddForm placeholder="Nome da nova área (ex.: Depósito C)" disabled={!admin} onAdd={(v) => result(actions.addArea(unidade.nome, v), `Área ${v} cadastrada`)} />
          {unidade.areas.length === 0 ? <p className="text-sm text-muted-foreground">Nenhuma área cadastrada nesta unidade.</p> : (
            <ul className="divide-y">
              {unidade.areas.map((a) => (
                <li key={a} className="py-2">
                  <EditableRow value={a} disabled={!admin}
                    badge={<span className="font-mono text-[11px] text-muted-foreground">{sensoresPorArea(a)} sensor(es)</span>}
                    onSave={(v) => result(actions.renomearArea(unidade.nome, a, v), "Área renomeada")}
                    onDelete={() => result(actions.removerArea(unidade.nome, a), "Área excluída")} />
                </li>
              ))}
            </ul>
          )}
          <p className="text-xs text-muted-foreground">Renomear uma área atualiza automaticamente sensores, ocorrências e inspeções. Áreas com dispositivos instalados só podem ser excluídas após remover os dispositivos.</p>
        </section>
      </div>
    </div>
  );
}
