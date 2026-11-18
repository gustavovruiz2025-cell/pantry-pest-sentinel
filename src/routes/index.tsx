import { createFileRoute, Link } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { ArrowRight, ShieldCheck } from "lucide-react";
import artwork from "@/assets/pestguard-identidade.jpeg.asset.json";
export const Route = createFileRoute("/")({
  head: () => ({ meta: [
    { title: "PestGuard IoT — CD São Paulo" },
    { name: "description", content: "Acesso ao monitoramento de pragas em estocagem de alimentos do CD São Paulo." },
    { property: "og:title", content: "PestGuard IoT — CD São Paulo" },
    { property: "og:description", content: "Monitoramento de pragas e acesso por cargo." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" },
  ] }), component: Home,
});
function Home() {
  return <main className="welcome-page min-h-screen bg-ink text-ink-foreground">
    <header className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-6 py-5"><span className="font-semibold">PestGuard IoT</span><Button asChild variant="outline" className="border-ink-foreground/30 bg-transparent text-ink-foreground hover:bg-ink-foreground/10"><Link to="/auth">Entrar <ArrowRight /></Link></Button></header>
    <section className="mx-auto flex max-w-5xl flex-col items-center px-5 pb-10 text-center">
      <img src={artwork.url} alt="PestGuard IoT — CD São Paulo" className="welcome-art w-full object-contain" />
      <h1 className="mt-4 text-2xl font-semibold sm:text-3xl">PestGuard IoT</h1>
      <p className="mt-2 text-sm text-ink-foreground/75">Detecção de pragas em estocagem de alimentos</p>
      <Button asChild className="mt-6 bg-accent text-accent-foreground hover:bg-accent/90"><Link to="/auth">Acessar o sistema <ArrowRight /></Link></Button>
    </section>
    <footer className="mx-auto flex max-w-6xl flex-wrap items-center justify-center gap-3 border-t border-ink-foreground/15 px-5 py-5 text-xs text-ink-foreground/70"><ShieldCheck className="h-4 w-4 text-accent" />CD São Paulo · Operador · Administrador TI · Técnico · Gestor</footer>
  </main>;
}
