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

## AidTrace architecture
- Wallet libraries load only in the browser via a lazy provider behind ClientOnly in __root; routes use the Solana-free `useAidWallet` facade so SSR never imports web3.js.
- Resolve bare buffer and node:buffer imports to the browser buffer package in Vite, and explicitly import Buffer in wallet code; a global polyfill alone cannot repair dependencies whose named Buffer import is browser-externalized.
- Seeded distribution statuses are explicitly marked as simulations using is_dummy; leave transaction signatures and confirmation times empty and reject their on-chain confirmation, so demonstrations never impersonate verified ledger evidence.
- Confirmation and disbursement mutations use service-role-only transactional SQL functions after server wallet verification; ownership, unused nonce, deadline and append-only log insertion are atomic, so concurrent replay cannot report a second successful confirmation.
- Verify the RPC genesis hash before sending or reading confirmation transactions, so a substituted non-devnet endpoint cannot be accepted.
- Public audit projections exclude free-text notes as well as recipient identity fields, because notes can contain accidental personal data.
- Identity is wallet-based (signed login message verified with tweetnacl server-side); no Lovable Cloud auth. All DB access goes through server functions in src/lib/aidtrace.functions.ts; tables have RLS with no client policies.
- Recipient confirmations require both an exact signed message and a devnet Memo transaction; verify both signatures against the owner before calling the atomic SQL confirmation, so off-chain consent and on-chain evidence agree.
- Read distributions through the security-invoker lifecycle view; derive overdue status from disbursement time at read time and enforce the same deadline in the atomic write. Demo acceleration changes only simulated rows, so no scheduled polling or real deadline manipulation is needed.
- Server logic uses createServerFn instead of Edge Functions (TanStack Start platform rule).
- On-chain memos carry only cluster, distribusi id, salted hash, tahap, status, nominal and a per-record nonce; identity data stays off-chain. Why: brief forbids identity on-chain and nonces block signature replay.
- admin_log is append-only and hash-chained by DB triggers; daily anchors store a Merkle root + log chain head verified from a devnet memo. Why: admins cannot deny or rewrite actions.
- Recipient reads require a signed wallet login; public audit never returns recipient UUID, name or wallet. Why: prevents IDOR.
- PostgreSQL generates recipient and distribution IDs, distribution hashes, and demo seed rows; UI forms never carry IDs. Why: keep identifiers unique and records consistent at the database boundary.
