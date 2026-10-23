import nacl from "tweetnacl";
import bs58 from "bs58";
import { supabaseAdmin } from "@/integrations/supabase/client.server";
import type { AuthPayload } from "@/types";

export const db = supabaseAdmin;

/** Verifies the exact confirmation payload, independently of the cached login signature. */
export function verifyConfirmationSignature(wallet: string, message: string, signature: string): void {
  let valid = false;
  try {
    valid = nacl.sign.detached.verify(new TextEncoder().encode(message), bs58.decode(signature), bs58.decode(wallet));
  } catch { /* Invalid encodings are rejected like invalid signatures. */ }
  if (!valid) throw new Error("Tanda tangan konfirmasi tidak valid");
}

const MAX_AGE_MS = 12 * 60 * 60 * 1000;

/** Verify an ed25519 wallet signature over the AidTrace login message. */
export function verifyWallet(auth: AuthPayload): string {
  const lines = auth.message.split("\n");
  if (lines[0] !== "AidTrace Login (devnet)" || lines[1] !== `Wallet: ${auth.wallet}`) {
    throw new Error("Pesan login tidak valid");
  }
  const ts = Date.parse((lines[2] ?? "").replace("Waktu: ", ""));
  if (!Number.isFinite(ts) || Date.now() - ts > MAX_AGE_MS || ts - Date.now() > 60_000) {
    throw new Error("Sesi login kedaluwarsa, hubungkan ulang wallet");
  }
  const ok = nacl.sign.detached.verify(
    new TextEncoder().encode(auth.message),
    bs58.decode(auth.signature),
    bs58.decode(auth.wallet),
  );
  if (!ok) throw new Error("Tanda tangan wallet tidak valid");
  return auth.wallet;
}

export async function requireAdmin(auth: AuthPayload): Promise<string> {
  const wallet = verifyWallet(auth);
  const { data } = await db.from("admin_wallets").select("wallet").eq("wallet", wallet).maybeSingle();
  if (!data) throw new Error("Wallet ini bukan admin");
  return wallet;
}

export async function logAksi(actor: string, aksi: string, detail: Record<string, unknown>) {
  await db.from("admin_log").insert({ actor_wallet: actor, aksi, detail: detail as never });
}
