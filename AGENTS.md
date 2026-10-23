<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.
<!-- LOVABLE:END -->

- App state lives in a client-side store (`src/lib/pest-store.ts`) persisted to localStorage, with an IoT simulator standing in for an MQTT broker; why: offline-first demo without a backend yet.
- Availability simulation uses a browser-safe calculation module and a dedicated content route; why: deterministic scenarios can be tested without representing simulated records as production monitoring.
- Performance simulation uses deterministic browser-safe scenario data in a dedicated route, separate from operational state; why: hypothetical network and concurrent-user results must not be presented as real load tests.
- Scalability checks use isolated fixtures and the same pure IoT cycle as the operational simulator; why: exercise actual demo processing without mutating user records or claiming broker/production capacity.
