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
- Identity is wallet-based (signed login message verified with tweetnacl server-side); no Lovable Cloud auth. All DB access goes through server functions in src/lib/aidtrace.functions.ts; tables have RLS with no client policies.
- Recipient confirmations are devnet Memo transactions; the server re-reads the tx from devnet RPC and checks signer + memo before updating status, so the DB cannot claim a confirmation that is not on-chain.
- Server logic uses createServerFn instead of Edge Functions (TanStack Start platform rule).
