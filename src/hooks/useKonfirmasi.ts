import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useAidWallet } from "./useAidWallet";
import { konfirmasiDistribusi } from "@/lib/aidtrace.functions";
import { buildMemo, type JenisKonfirmasi } from "@/lib/solana";
import type { Distribusi } from "@/types";

/** Signs a devnet memo for the distribution, then records it after server-side on-chain check. */
export function useKonfirmasi() {
  const w = useAidWallet();
  const qc = useQueryClient();
  const [busy, setBusy] = useState(false);

  async function kirim(d: Distribusi, jenis: JenisKonfirmasi, nominalDiterima: number, catatan?: string): Promise<string> {
    if (!w.address) throw new Error("Hubungkan wallet dulu");
    setBusy(true);
    try {
      const memo = buildMemo({ id: d.id, hash: d.hash, jenis, nominal: nominalDiterima });
      const sig = await w.sendMemo(memo);
      await konfirmasiDistribusi({
        data: {
          distribusi_id: d.id,
          wallet: w.address,
          tx_signature: sig,
          jenis,
          nominal_diterima: jenis === "selisih" ? nominalDiterima : undefined,
          catatan,
        },
      });
      await qc.invalidateQueries({ queryKey: ["my-distribusi"] });
      return sig;
    } finally {
      setBusy(false);
    }
  }
  return { kirim, busy };
}
