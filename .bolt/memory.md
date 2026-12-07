# Project memory

## Product intent & audience

- Project "Synoma" runs on Bolt with a Supabase backend.
- Synoma uses an Anthropic API key; currently it is read from a value stored in the app's Supabase database, with migration toward Bolt's Secrets panel (`ANTHROPIC_API_KEY`) as the preferred location.
- The user appears to be a non-technical owner/operator, guided step-by-step through the Bolt UI (not the codebase).

## Brand personality & voice

- Assistant communicates in Spanish (Rioplatense style, e.g. "tocá", "vos" forms).

## Visual design & UX direction

- No aesthetic or design direction inferred yet.

## Decisions, constraints & rationale

- API keys should live in Bolt's database/Secrets panel (cylinder icon → Secrets tab, keys prefixed `SUPABASE_`), not in conversation or client code — pasting the key in chat is treated as a fallback with an explicit security caveat.
- Bolt's top navigation/database icon can render clipped on mobile; guidance is to use desktop for panel-based settings.

## Open questions & assumptions

- Whether the user owns the Synoma project (ownership/admin access is required to add Secrets).
- Confirm the new `ANTHROPIC_API_KEY` gets stored properly and Synoma picks it up without code changes.