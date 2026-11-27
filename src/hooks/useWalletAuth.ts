import { useCallback } from "react";
import { useQuery } from "@tanstack/react-query";
import bs58 from "bs58";
import { useAidWallet } from "./useAidWallet";
import { getRole } from "@/lib/aidtrace.functions";
import { loginMessage } from "@/lib/solana";
import type { AuthPayload } from "@/types";

const KEY = "aidtrace-auth";
const MAX_AGE_MS = 11 * 60 * 60 * 1000;

export function useWalletAuth() {
  const w = useAidWallet();
  const role = useQuery({
    queryKey: ["role", w.address],
    queryFn: () => getRole({ data: { wallet: w.address ?? "" } }),
    enabled: !!w.address,
  });

  /** Returns a cached signed login message, or asks the wallet to sign one (free, no transaction). */
  const getAuth = useCallback(async (): Promise<AuthPayload> => {
    if (!w.address) throw new Error("Hubungkan wallet dulu");
    const raw = sessionStorage.getItem(KEY);
    if (raw) {
      const cached = JSON.parse(raw) as AuthPayload & { at: number };
      if (cached.wallet === w.address && Date.now() - cached.at < MAX_AGE_MS) return cached;
    }
    if (!w.signMessage) throw new Error("Wallet ini tidak mendukung tanda tangan pesan");
    const message = loginMessage(w.address);
    const sig = await w.signMessage(new TextEncoder().encode(message));
    const payload: AuthPayload = { wallet: w.address, message, signature: bs58.encode(sig) };
    sessionStorage.setItem(KEY, JSON.stringify({ ...payload, at: Date.now() }));
    return payload;
  }, [w]);

  return {
    wallet: w,
    roles: role.data?.roles ?? [],
    adminExists: role.data?.adminExists ?? true,
    roleLoading: role.isLoading,
    roleError: role.error instanceof Error ? role.error.message : null,
    refetchRole: role.refetch,
    getAuth,
  };
}
