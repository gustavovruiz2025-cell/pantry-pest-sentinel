import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { useSuspenseQuery, useQueryClient, queryOptions } from "@tanstack/react-query";
import { createAccount, changeRole, listAccounts } from "@/lib/accounts.functions";
import { ROLE_LABELS, type Role } from "@/lib/rbac";
import { Button } from "@/components/ui/button";
import { UserPlus } from "lucide-react";
export const accountsOptions = queryOptions({ queryKey: ["accounts"], queryFn: () => listAccounts() });
export function AccountManagement() {
  const { data } = useSuspenseQuery(accountsOptions);
  const qc = useQueryClient();
  const create = useServerFn(createAccount); const change = useServerFn(changeRole);
  const [form, setForm] = useState({ nome: "", email: "", password: "", role: "operador" as Role });
  const [busy, setBusy] = useState(false); const [message, setMessage] = useState("");
  async function submit(e: React.FormEvent) {
    e.preventDefault(); setBusy(true); setMessage("");
    try { await create({ data: form }); setForm({ nome: "", email: "", password: "", role: "operador" }); await qc.invalidateQueries({ queryKey: ["accounts"] }); setMessage("Conta criada. O usuário já pode entrar com o email e a senha definidos."); }
    catch (error) { setMessage(error instanceof Error ? error.message : "Não foi possível criar a conta."); }
    finally { setBusy(false); }
  }
  return <div className="space-y-6">
    <form onSubmit={submit} className="grid gap-4 border-b pb-6 sm:grid-cols-2">
      <h2 className="text-lg font-semibold sm:col-span-2">Criar usuário</h2>
      <label className="text-sm">Nome<input required maxLength={120} className="field mt-1" value={form.nome} onChange={e => setForm({ ...form, nome: e.target.value })} /></label>
      <label className="text-sm">Email<input required type="email" className="field mt-1" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} /></label>
      <label className="text-sm">Senha inicial<input required type="password" autoComplete="new-password" minLength={8} maxLength={128} className="field mt-1" value={form.password} onChange={e => setForm({ ...form, password: e.target.value })} /></label>
      <label className="text-sm">Cargo<select className="field mt-1" value={form.role} onChange={e => setForm({ ...form, role: e.target.value as Role })}>{Object.entries(ROLE_LABELS).map(([r, label]) => <option key={r} value={r}>{label}</option>)}</select></label>
      <Button disabled={busy} className="w-fit"><UserPlus />{busy ? "Criando…" : "Criar conta"}</Button>
      {message && <p role="status" className="text-sm sm:col-span-2">{message}</p>}
    </form>
    <div className="overflow-x-auto"><table className="table-x"><thead><tr><th>Nome</th><th>Cargo</th></tr></thead><tbody>{data.map(u => <tr key={u.id}><td>{u.nome}</td><td><select aria-label={`Cargo de ${u.nome}`} className="field" value={u.role} onChange={async e => {
      try { await change({ data: { id: u.id, role: e.target.value as Role } }); await qc.invalidateQueries(); }
      catch (error) { setMessage(error instanceof Error ? error.message : "Falha ao alterar cargo."); }
    }}>{Object.entries(ROLE_LABELS).map(([r, label]) => <option key={r} value={r}>{label}</option>)}</select></td></tr>)}</tbody></table></div>
  </div>;
}