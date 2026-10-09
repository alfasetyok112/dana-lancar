import { createContext, useContext, type ComponentType } from "react";

/** Solana-free wallet facade so routes never import wallet libraries during SSR. */
export interface AidWallet {
  address: string | null;
  connected: boolean;
  signMessage: ((msg: Uint8Array) => Promise<Uint8Array>) | null;
  /** Sends a devnet Memo transaction signed by the connected wallet; returns its signature. */
  sendMemo: (memo: string) => Promise<string>;
  disconnect: () => Promise<void>;
  ConnectButton: ComponentType;
}

export const AidWalletContext = createContext<AidWallet | null>(null);

export function useAidWallet(): AidWallet {
  const ctx = useContext(AidWalletContext);
  if (!ctx) throw new Error("useAidWallet harus di dalam WalletProviders");
  return ctx;
}
