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
- Seeded distribution statuses are explicitly marked as simulations using is_dummy; leave transaction signatures and confirmation times empty and reject their on-chain confirmation, so demonstrations never impersonate verified ledger evidence.
- Conditional confirmation updates must return an updated row before logging success, so concurrent replay cannot report a second successful confirmation.
- Verify the RPC genesis hash before sending or reading confirmation transactions, so a substituted non-devnet endpoint cannot be accepted.
- Public audit projections exclude free-text notes as well as recipient identity fields, because notes can contain accidental personal data.
- Identity is wallet-based (signed login message verified with tweetnacl server-side); no Lovable Cloud auth. All DB access goes through server functions in src/lib/aidtrace.functions.ts; tables have RLS with no client policies.
- Recipient confirmations are devnet Memo transactions; the server re-reads the tx from devnet RPC and checks signer + memo before updating status, so the DB cannot claim a confirmation that is not on-chain.
- Server logic uses createServerFn instead of Edge Functions (TanStack Start platform rule).
- On-chain memos carry only cluster, distribusi id, salted hash, tahap, status, nominal and a per-record nonce; identity data stays off-chain. Why: brief forbids identity on-chain and nonces block signature replay.
- admin_log is append-only and hash-chained by DB triggers; daily anchors store a Merkle root + log chain head verified from a devnet memo. Why: admins cannot deny or rewrite actions.
- Recipient reads require a signed wallet login; public audit never returns recipient UUID, name or wallet. Why: prevents IDOR.
