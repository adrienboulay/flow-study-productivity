<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `add_connector` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Flow architecture
- Keep material finishes in shared CSS tokens and UI primitives; reserve backdrop blur for floating navigation/player surfaces to preserve readability and scrolling performance.
- All app data lives in one persisted zustand store (src/lib/store.ts, localStorage, skipHydration + rehydrate in __root) — the app is local-first with no backend.
- Each bottom-bar module is its own route file; shared UI primitives live in src/components/flow/ui.tsx.
- Keep the HTML5 ambient player mounted in the shared root so playback survives module navigation; Web Audio and MediaSession are optional client-only enhancements.
- Keep calendar-day insights in the browser-safe insights module and optional lesson format/review fields in the existing persisted store to preserve older local data.
- Shared dictation owns recognition lifecycle and replacement-style interim transcripts to avoid duplicated streaming text and permit immediate keyboard interruption.
- Store timer deadlines and paused seconds globally; the root FocusClock advances elapsed cycles from their original deadlines so navigation and suspended tabs cannot reset timing.
- Parse pasted study content locally into editable drafts; require an explicit preview before batch saves, reject ambiguous QCM answers until corrected, and launch the saved format directly from the format-first creation flow.
- Keep QCM sessions in the shared Quiz component with a finite shuffled queue and recorded answers; shuffle only unanswered cards and persist lesson scores only at completion to avoid repeated questions and partial results.
- Calendar pointer gestures resolve destination columns by screen coordinates; commit date/time changes through the shared store for touch and mouse parity.
