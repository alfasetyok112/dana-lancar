import { useState } from "react";
import bs58 from "bs58";
import { useServerFn } from "@tanstack/react-start";
import { useQueryClient } from "@tanstack/react-query";
import { useWalletAuth } from "./useWalletAuth";
import { konfirmasiDistribusi } from "@/lib/aidtrace.functions";
import { buildMemo, type JenisKonfirmasi } from "@/lib/solana";
import type { Distribusi } from "@/types";

/** Signs a devnet memo for the distribution, then records it after server-side on-chain check. */
export function useKonfirmasi() {
  const { wallet: w, getAuth } = useWalletAuth();
  const qc = useQueryClient();
  const [busy, setBusy] = useState(false);
  const confirmFn = useServerFn(konfirmasiDistribusi);

  async function kirim(d: Distribusi, jenis: JenisKonfirmasi, nominalDiterima: number, catatan?: string): Promise<string> {
    if (!w.address) throw new Error("Hubungkan wallet dulu");
    setBusy(true);
    try {
      const auth = await getAuth();
      const memo = buildMemo({ id: d.id, hash: d.hash, tahap: d.tahap, jenis, nominal: nominalDiterima, nonce: d.nonce });
      if (!w.signMessage) throw new Error("Wallet tidak mendukung tanda tangan pesan");
      const messageSignature = bs58.encode(await w.signMessage(new TextEncoder().encode(memo)));
      const sig = await w.sendMemo(memo);
      await confirmFn({
        data: {
          distribusi_id: d.id,
          auth,
          nonce: d.nonce,
          message_signature: messageSignature,
          tx_signature: sig,
          jenis,
          nominal_dilaporkan: jenis === "selisih" ? nominalDiterima : undefined,
          catatan,
        },
      });
      await qc.invalidateQueries({ queryKey: ["my-distribusi"] });
      await qc.invalidateQueries({ queryKey: ["admin-dashboard"] });
      await qc.invalidateQueries({ queryKey: ["audit"] });
      return sig;
    } finally {
      setBusy(false);
    }
  }
  return { kirim, busy };
}
