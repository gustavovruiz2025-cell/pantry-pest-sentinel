import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

export const identity = createServerFn({ method: "POST" }).middleware([requireSupabaseAuth]).handler(async ({ context }) => {
  const [profile, role] = await Promise.all([
    context.supabase.from("profiles").select("nome").eq("id", context.userId).single(),
    context.supabase.from("user_roles").select("role").eq("user_id", context.userId).single(),
  ]);
  if (profile.error || role.error) throw new Error("Não foi possível carregar seu perfil.");
  return { id: context.userId, nome: profile.data.nome, role: role.data.role };
});

export const listAccounts = createServerFn({ method: "POST" }).middleware([requireSupabaseAuth]).handler(async ({ context }) => {
  const { data: allowed } = await context.supabase.rpc("has_role", { _user_id: context.userId, _role: "admin" });
  if (!allowed) throw new Error("Acesso restrito ao Administrador TI.");
  const [profiles, roles] = await Promise.all([context.supabase.from("profiles").select("id,nome"), context.supabase.from("user_roles").select("user_id,role")]);
  if (profiles.error || roles.error) throw new Error("Não foi possível consultar os usuários.");
  return profiles.data.map(p => ({ ...p, role: roles.data.find(r => r.user_id === p.id)?.role ?? "operador" as const }));
});

export const createAccount = createServerFn({ method: "POST" }).middleware([requireSupabaseAuth])
  .inputValidator(z.object({ nome: z.string().trim().min(1).max(120), email: z.string().email().max(254), password: z.string().min(8).max(128), role: z.enum(["admin", "gestor", "operador", "tecnico"]) }))
  .handler(async ({ context, data }) => {
    const { data: allowed } = await context.supabase.rpc("has_role", { _user_id: context.userId, _role: "admin" });
    if (!allowed) throw new Error("Acesso restrito ao Administrador TI.");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const result = await supabaseAdmin.auth.admin.createUser({ email: data.email, password: data.password, email_confirm: true, user_metadata: { nome: data.nome } });
    if (result.error || !result.data.user) throw new Error("Não foi possível criar a conta. Verifique o email e a senha.");
    const update = await supabaseAdmin.from("user_roles").update({ role: data.role }).eq("user_id", result.data.user.id);
    if (update.error) { await supabaseAdmin.auth.admin.deleteUser(result.data.user.id); throw new Error("Não foi possível definir o cargo."); }
    return { ok: true };
  });

export const changeRole = createServerFn({ method: "POST" }).middleware([requireSupabaseAuth])
  .inputValidator(z.object({ id: z.string().uuid(), role: z.enum(["admin", "gestor", "operador", "tecnico"]) }))
  .handler(async ({ context, data }) => {
    const { data: allowed } = await context.supabase.rpc("has_role", { _user_id: context.userId, _role: "admin" });
    if (!allowed) throw new Error("Acesso restrito ao Administrador TI.");
    if (data.id === context.userId) throw new Error("Você não pode alterar seu próprio cargo.");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const result = await supabaseAdmin.from("user_roles").update({ role: data.role }).eq("user_id", data.id);
    if (result.error) throw new Error("Não foi possível alterar o cargo.");
    return { ok: true };
  });