// Browser-safe Solana helpers (no web3.js import here so the server can use it too).
export const CLUSTER = "devnet" as const;
export const RPC_URL = "https://api.devnet.solana.com";
export const MEMO_PROGRAM_ID = "MemoSq4gqABAXKb96qnH8TysNcWxMyWCqXgDLGmfcHr";

export function explorerTx(sig: string): string {
  return `https://explorer.solana.com/tx/${sig}?cluster=devnet`;
}

export function shortId(id: string, n = 8): string {
  return id.length <= n ? id : id.slice(0, n);
}

export function shortAddr(a: string): string {
  return a.length > 10 ? `${a.slice(0, 4)}…${a.slice(-4)}` : a;
}

export type JenisKonfirmasi = "utuh" | "selisih";

export function buildMemo(p: {
  id: string;
  hash: string;
  jenis: JenisKonfirmasi;
  nominal: number;
}): string {
  return `AidTrace|v1|${p.id}|${p.hash}|${p.jenis === "utuh" ? "UTUH" : "SELISIH"}|${p.nominal}`;
}

export function loginMessage(wallet: string): string {
  return `AidTrace Login (devnet)\nWallet: ${wallet}\nWaktu: ${new Date().toISOString()}\nPesan ini hanya untuk masuk. Tidak ada biaya dan tidak membagikan seed phrase.`;
}

export const rupiah = (n: number): string =>
  new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 0 }).format(n);

interface ParsedIx {
  program?: string;
  programId?: string;
  parsed?: unknown;
}
interface ParsedTx {
  meta: { err: unknown } | null;
  transaction: {
    message: {
      accountKeys: { pubkey: string; signer: boolean }[];
      instructions: ParsedIx[];
    };
  };
}

/** Fetch a devnet transaction and return its memo + fee payer. Works in browser and worker. */
export async function fetchMemoTx(
  sig: string,
): Promise<{ ok: boolean; memo: string | null; signer: string | null }> {
  const res = await fetch(RPC_URL, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      jsonrpc: "2.0",
      id: 1,
      method: "getTransaction",
      params: [sig, { encoding: "jsonParsed", commitment: "confirmed", maxSupportedTransactionVersion: 0 }],
    }),
  });
  const json = (await res.json()) as { result: ParsedTx | null };
  const tx = json.result;
  if (!tx) return { ok: false, memo: null, signer: null };
  const memoIx = tx.transaction.message.instructions.find(
    (i) => i.programId === MEMO_PROGRAM_ID || i.program === "spl-memo",
  );
  const signer = tx.transaction.message.accountKeys.find((k) => k.signer)?.pubkey ?? null;
  return {
    ok: tx.meta?.err == null,
    memo: typeof memoIx?.parsed === "string" ? memoIx.parsed : null,
    signer,
  };
}
