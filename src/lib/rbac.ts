export const ROLE_LABELS = { admin: "Administrador TI", gestor: "Gestor", operador: "Operador", tecnico: "Técnico" } as const;
export type Role = keyof typeof ROLE_LABELS;
const ALL: Role[] = ["admin", "gestor", "operador", "tecnico"];
export const ROLE_PERMISSIONS: Record<string, readonly Role[]> = {
  dashboard: ALL, mapa: ALL, alertas: ALL, ocorrencias: ALL, inspecoes: ALL,
  dispositivos: ["admin", "gestor"], regras: ["admin"], usuarios: ["admin"], unidades: ["admin"],
  relatorios: ["admin", "gestor"], auditoria: ["admin", "gestor"], acesso: ["admin"],
  "logs-imutaveis": ["admin", "gestor"], "api-rest": ["admin"],
  disponibilidade: ["admin", "gestor"], performance: ["admin", "gestor"], escalabilidade: ["admin", "gestor"],
  atribuir: ["admin", "gestor"], concluir: ["admin", "gestor", "tecnico"],
  corrigir: ["admin", "gestor", "tecnico"], reconhecer: ALL, registrar: ALL, sincronizar: ALL,
  simulador: ["admin"],
};
export function hasPermission(role: Role | null | undefined, permission: string) {
  return !!role && (ROLE_PERMISSIONS[permission]?.includes(role) ?? false);
}