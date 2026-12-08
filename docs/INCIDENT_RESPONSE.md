# Incident response runbook

Use this when you suspect a breach, leaked key, abuse of payments, or mass unauthorized access.

## Contacts (fill in)

| Role | Name | Channel |
|------|------|---------|
| Incident lead | _TBD_ | |
| Engineering | _TBD_ | |
| Legal / ODPC liaison | _TBD_ | |
| Hosting (Vercel/Netlify) | _TBD_ | |
| Supabase project owner | _TBD_ | |

**Kenya ODPC:** if personal data of Kenya residents is involved and there is a real risk of harm, notify the Data Commissioner within **72 hours** of awareness. Processors alert the controller within **48 hours**. Confirm controller/processor registration status (see `security/MANUAL_ACTIONS.md`).

## Detect

Watch for: spike in failed logins, sudden wallet credits, new admin roles, mass exports, billing spikes (AI/Resend/M-Pesa), Sentry error storms, GitHub secret scanning alerts.

## Contain

1. Disable risky features if needed (maintenance mode / feature flags): demo (`VITE_ENABLE_DEMO`), M-Pesa STK, AI functions, `send-email`.
2. Revoke sessions: Supabase Auth → users → sign out / ban compromised accounts.
3. Rotate secrets that may be exposed (never paste values into chat/tickets):
   - `SUPABASE_ACCESS_TOKEN` (PAT)
   - `SUPABASE_SERVICE_ROLE_KEY`
   - `MPESA_*`, `RESEND_API_KEY`, `LOVABLE_API_KEY`, `INTERNAL_EMAIL_SECRET`, `MPESA_CALLBACK_SECRET`
   - Hosting env vars; redeploy Edge Functions after secret updates
4. Block abuse IPs at CDN/WAF if available.
5. Preserve logs (Auth, Edge, hosting, Sentry) — do not wipe.

## Eradicate

- Identify root cause (leaked key, forged callback, IDOR, XSS → session theft).
- Ship fix on `security/hardening` → PR → `main`.
- Confirm RLS / Edge auth for the affected path.

## Recover

- Restore from backup only if data integrity is broken; document restore time.
- Re-enable features gradually; monitor wallets and admin actions.
- Notify affected users when legally required or when credentials were exposed.

## Post-mortem

Within 5 business days: timeline, impact, root cause, what worked, action items, owners, due dates. Update this runbook and `security/SECURITY_AUDIT.md` findings.
