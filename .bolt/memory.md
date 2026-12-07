# Project memory

## Product intent & audience

- Project "Synoma" runs on Bolt with a Supabase backend and calls the Anthropic API.
- The user appears to be a non-technical owner/operator, guided step-by-step through the Bolt UI (not the codebase).

## Brand personality & voice

- Assistant communicates in Spanish (Rioplatense style, e.g. "tocá", "vos" forms).

## Visual design & UX direction

- No aesthetic or design direction inferred yet.

## Decisions, constraints & rationale

- `ANTHROPIC_API_KEY` was successfully loaded into Bolt's Secrets panel with the correct name; Synoma reads it first (before any older key), with no app code changes needed.
- API keys should live in Bolt's Secrets panel, never in conversation or client code.
- Anthropic usage limits are per account/organization, not per key: replacing the key with one from the same account won't resolve rate-limit errors. Remedies: raise credit/limits in Anthropic console (Settings > Limits) or create a separate account/org for Synoma with its own credit.
- Debugging approach for key issues: distinguish error types — 429/"rate limit" = shared quota; "invalid"/"authentication" = key misconfigured.
- Bolt's top navigation/database icon can render clipped on mobile; guidance is to use desktop for panel-based settings.

## Open questions & assumptions

- Awaiting the exact error message/screenshot Synoma shows on failure to confirm whether it's a shared-quota (429) vs. bad-key issue.
- Whether the user can access/modify the Anthropic account's limits or create a separate organization for Synoma.
- Older Anthropic key origin (previously stored in Supabase DB) is superseded but may still exist as fallback.