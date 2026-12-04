// Browser-safe Solana helpers (no web3.js import here so the server can use it too).
export const CLUSTER = "devnet" as const;
export const RPC_URL = "https://api.devnet.solana.com";
export const DEVNET_GENESIS_HASH = "EtWTRABZaYq6iMfeYKouRu166VU2xqa1wcaWoxPkrZBG";
export function requireDevnet(genesisHash: string): void {
  if (genesisHash !== DEVNET_GENESIS_HASH) throw new Error("Jaringan selain Solana devnet ditolak");
}
export const MEMO_PROGRAM_ID = "MemoSq4gqABAXKb96qnH8TysNcWxMyWCqXgDLGmfcHr";

export function explorerTx(sig: string): string {
  return `https://explorer.solana.com/tx/${sig}?cluster=devnet`;
}

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * UUID ditampilkan sebagai "awal…akhir" karena ID dummy berbagi awalan yang sama (mis. a1d00001-...).
 * Nilai lain (hash, signature) tetap dipotong dari depan.
 */
export function shortId(id: string, n = 8): string {
  if (UUID_RE.test(id)) return `${id.slice(0, 4)}…${id.slice(-4)}`;
  return id.length <= n ? id : id.slice(0, n);
}

/** Cocokkan UUID dengan kunci pengguna: awalan, akhiran, bagian di tengah (min 8 karakter), atau format "awal…akhir". */
export function cocokId(id: string, key: string): boolean {
  const k = key.trim().toLowerCase();
  const lower = id.toLowerCase();
  const pendek = /^([0-9a-f]{4})[….]{1,3}([0-9a-f]{4})$/.exec(k);
  if (pendek) return lower.startsWith(pendek[1] ?? "~") && lower.endsWith(pendek[2] ?? "~");
  return k.length >= 8 && lower.includes(k);
}

export function shortAddr(a: string): string {
  return a.length > 10 ? `${a.slice(0, 4)}…${a.slice(-4)}` : a;
}

export type JenisKonfirmasi = "utuh" | "selisih";

/**
 * Confirmation memo (on-chain). Contains only non-identifying data:
 * cluster, distribusi id, salted hash, tahap, status, nominal, one-time nonce.
 * Never put names, NIK, addresses, phone numbers or wallet↔identity mapping here.
 */
export function buildMemo(p: {
  id: string;
  hash: string;
  tahap: string;
  jenis: JenisKonfirmasi;
  nominal: number;
  nonce: string;
}): string {
  return `AidTrace|v2|${CLUSTER}|${p.id}|${p.hash}|${p.tahap}|${p.jenis === "utuh" ? "UTUH" : "SELISIH"}|${p.nominal}|${p.nonce}`;
}

/** Pre-nonce memo format, only used so the audit page can still verify older records. */
export function buildMemoV1(p: { id: string; hash: string; jenis: JenisKonfirmasi; nominal: number }): string {
  return `AidTrace|v1|${p.id}|${p.hash}|${p.jenis === "utuh" ? "UTUH" : "SELISIH"}|${p.nominal}`;
}

/** Daily anchor memo: Merkle root of distribution hashes + latest admin-log chain hash. */
export function anchorMemo(p: { tanggal: string; batchHash: string; logHash: string; jumlah: number }): string {
  return `AidTrace|anchor|${CLUSTER}|${p.tanggal}|${p.jumlah}|${p.batchHash}|${p.logHash}`;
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
  const genesisResponse = await fetch(RPC_URL, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "getGenesisHash" }),
  });
  if (!genesisResponse.ok) throw new Error("Jaringan devnet tidak dapat diperiksa");
  const genesis = (await genesisResponse.json()) as { result?: string };
  requireDevnet(genesis.result ?? "");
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
