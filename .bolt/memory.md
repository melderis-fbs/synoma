# Project memory

## Product intent & audience

- Project "Synoma" runs on Bolt with a Supabase backend and calls the Anthropic API.
- The user appears to be a non-technical owner/operator, guided step-by-step through the Bolt UI (not the codebase).
- Synoma is a client-facing app (end users are "clientes") storing per-client data: perfiles de marca, conversaciones/mensajes, contenidos guardados, análisis visuales, llamadas + análisis de llamadas, guiones de venta, reglas de estilo. Clients log in with email (access codes/sessions exist but are not needed for migration).
- Scale snapshot (from export): 161 clientes, 130 perfiles de marca, 165 conversaciones / ~23.9k mensajes, 1.592 contenidos, 53 análisis visuales, 124 llamadas / 113 análisis / 29 guiones, 4 reglas de estilo.
- User is migrating the app to another Bolt project.

## Brand personality & voice

- Assistant communicates in Spanish (Rioplatense style, e.g. "tocá", "vos" forms).

## Visual design & UX direction

- No aesthetic or design direction inferred yet.

## Decisions, constraints & rationale

- `ANTHROPIC_API_KEY` was successfully loaded into Bolt's Secrets panel with the correct name; Synoma reads it first (before any older key), with no app code changes needed.
- API keys should live in Bolt's Secrets panel, never in conversation or client code. Keys in use: Anthropic, GoHighLevel, Resend — all must be re-entered in Secrets of any new project.
- Anthropic usage limits are per account/organization, not per key: replacing the key with one from the same account won't resolve rate-limit errors. Remedies: raise credit/limits in Anthropic console (Settings > Limits) or create a separate account/org for Synoma with its own credit.
- Debugging approach for key issues: distinguish error types — 429/"rate limit" = shared quota; "invalid"/"authentication" = key misconfigured.
- Bolt's top navigation/database icon can render clipped on mobile; guidance is to use desktop for panel-based settings.
- Hidden folders don't persist in Bolt across days; all data remains in Synoma's Supabase DB and can be re-exported.
- Large project files may not appear in Bolt's file list; delivering exports via Supabase Storage signed URLs works reliably.
- Export delivered: single 25 MB zip `synoma-exportacion-completa.zip` in Supabase Storage bucket `exportaciones`, shared via private signed link (24h validity). Includes all client data + 26 chat attachment PDFs (~10 MB each) + a guide with import order; excludes Secrets keys (re-enter manually) and access codes/open sessions (clients re-enter via email).
- Signed links expire after 24h; a re-issue flow now exists to generate a fresh link from the stored zip without re-uploading. A second link was issued on request; user hadn't yet confirmed downloading the zip.
- Migration path agreed: user downloads the project from Bolt's menu, uploads to new project, and imports data per the instructions file.
- GitHub caveat: if the project is connected to GitHub, a visible export file with client data (emails, conversations, call transcripts) will be pushed to the repo. Disconnect GitHub first or accept the copy lands there; Storage-based delivery avoids this.
- Security issue found: a client's full conversation (Cintia Galicia) is publicly readable on the published web via direct link; removal offered three times now, user hasn't answered.

## Open questions & assumptions

- Awaiting the exact error message/screenshot Synoma shows on failure to confirm whether it's a shared-quota (429) vs. bad-key issue.
- Whether the user can access/modify the Anthropic account's limits or create a separate organization for Synoma.
- Older Anthropic key origin (previously stored in Supabase DB) is superseded but may still exist as fallback.
- Pending user decisions: (1) whether to remove the publicly exposed Cintia Galicia conversation (re-asked multiple times); (2) whether the project is connected to GitHub; (3) confirmation that the export zip was downloaded (with the reissued link) so the Storage copy can be deleted; (4) confirmation when migration is complete.