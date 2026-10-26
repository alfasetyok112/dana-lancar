import { useCallback, useMemo, type ReactNode } from "react";
import { Buffer } from "buffer/";
import { ConnectionProvider, WalletProvider, useConnection, useWallet } from "@solana/wallet-adapter-react";
import { WalletModalProvider, WalletMultiButton } from "@solana/wallet-adapter-react-ui";
import { PhantomWalletAdapter } from "@solana/wallet-adapter-phantom";
import { SolflareWalletAdapter } from "@solana/wallet-adapter-solflare";
import { WalletAdapterNetwork } from "@solana/wallet-adapter-base";
import { PublicKey, Transaction, TransactionInstruction } from "@solana/web3.js";
import "@solana/wallet-adapter-react-ui/styles.css";
import { AidWalletContext, type AidWallet } from "@/hooks/useAidWallet";
import { MEMO_PROGRAM_ID, RPC_URL, requireDevnet } from "@/lib/solana";

function ConnectButton() {
  return <WalletMultiButton>Hubungkan Wallet</WalletMultiButton>;
}

function Bridge({ children }: { children: ReactNode }) {
  const { publicKey, connected, signMessage, sendTransaction, disconnect } = useWallet();
  const { connection } = useConnection();

  const sendMemo = useCallback(
    async (memo: string): Promise<string> => {
      if (!publicKey) throw new Error("Wallet belum terhubung");
      requireDevnet(await connection.getGenesisHash());
      const balance = await connection.getBalance(publicKey);
      if (balance < 10_000) {
        throw new Error("Saldo SOL devnet kosong. Minta SOL gratis di faucet.solana.com lalu coba lagi.");
      }
      const tx = new Transaction().add(
        new TransactionInstruction({
          programId: new PublicKey(MEMO_PROGRAM_ID),
          keys: [{ pubkey: publicKey, isSigner: true, isWritable: false }],
          data: Buffer.from(memo, "utf8"),
        }),
      );
      const latest = await connection.getLatestBlockhash("confirmed");
      tx.recentBlockhash = latest.blockhash;
      tx.feePayer = publicKey;
      const sig = await sendTransaction(tx, connection);
      await connection.confirmTransaction({ signature: sig, ...latest }, "confirmed");
      return sig;
    },
    [publicKey, connection, sendTransaction],
  );

  const value = useMemo<AidWallet>(
    () => ({
      address: publicKey?.toBase58() ?? null,
      connected,
      signMessage: signMessage ?? null,
      sendMemo,
      disconnect,
      ConnectButton,
    }),
    [publicKey, connected, signMessage, sendMemo, disconnect],
  );
  return <AidWalletContext.Provider value={value}>{children}</AidWalletContext.Provider>;
}

export default function WalletProviders({ children }: { children: ReactNode }) {
  const wallets = useMemo(
    () => [new PhantomWalletAdapter(), new SolflareWalletAdapter({ network: WalletAdapterNetwork.Devnet })],
    [],
  );
  return (
    <ConnectionProvider endpoint={RPC_URL}>
      <WalletProvider wallets={wallets} autoConnect>
        <WalletModalProvider>
          <Bridge>{children}</Bridge>
        </WalletModalProvider>
      </WalletProvider>
    </ConnectionProvider>
  );
}
