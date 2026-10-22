import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  from: vi.fn(), verifyWallet: vi.fn(), requireAdmin: vi.fn(), logAksi: vi.fn(), fetchMemoTx: vi.fn(),
}));
vi.mock("@tanstack/react-start", () => ({
  createServerFn: () => {
    const builder = {
      inputValidator: (_validator: unknown) => builder,
      handler: (handler: (input: { data: unknown }) => unknown) => handler,
    };
    return builder;
  },
}));
vi.mock("@/lib/aidtrace.server", () => ({ db: { from: mocks.from }, ...mocks }));
vi.mock("@/lib/solana", async (original) => ({
  ...await original<typeof import("@/lib/solana")>(), fetchMemoTx: mocks.fetchMemoTx,
}));
import { konfirmasiDistribusi, myDistribusi } from "@/lib/aidtrace.functions";
import { buildMemo } from "@/lib/solana";

function query(result: unknown) {
  const chain = {
    select: vi.fn(() => chain), eq: vi.fn(() => chain), update: vi.fn(() => chain),
    order: vi.fn(() => Promise.resolve(result)), maybeSingle: vi.fn(() => Promise.resolve(result)),
  };
  return chain;
}
const row = {
  id: "distribution-1", penerima_id: "recipient-1", nominal: 750000, tahap: "Tahap 2",
  hash: "salted-hash", nonce: "nonce-1", status: "menunggu", is_dummy: false,
  penerima: { wallet_address: "owner-wallet" },
};
const auth = { wallet: "owner-wallet", message: "signed-login", signature: "signed-message" };
const input = { auth, distribusi_id: row.id, tx_signature: "devnet-signature", jenis: "utuh" as const };

beforeEach(() => {
  vi.resetAllMocks();
  mocks.verifyWallet.mockReturnValue("owner-wallet");
});

describe("Acceptance security boundaries", () => {
  it("reads only the signed wallet recipient distributions", async () => {
    const recipient = query({ data: { id: "recipient-1" } });
    const distributions = query({ data: [{ id: "owned-distribution" }] });
    mocks.from.mockReturnValueOnce(recipient).mockReturnValueOnce(distributions);
    const result = await myDistribusi({ data: auth });
    expect(recipient.eq).toHaveBeenCalledWith("wallet_address", "owner-wallet");
    expect(distributions.eq).toHaveBeenCalledWith("penerima_id", "recipient-1");
    expect(result).toEqual([{ id: "owned-distribution" }]);
  });
  it("rejects a different wallet before any transaction lookup", async () => {
    mocks.verifyWallet.mockReturnValue("attacker-wallet");
    mocks.from.mockReturnValue(query({ data: row }));
    await expect(konfirmasiDistribusi({ data: input })).rejects.toThrow("Wallet bukan pemilik");
    expect(mocks.fetchMemoTx).not.toHaveBeenCalled();
  });
  it("rejects a competing replay whose conditional update returns zero rows", async () => {
    mocks.from.mockReturnValueOnce(query({ data: row })).mockReturnValueOnce(query({ data: null, error: null }));
    mocks.fetchMemoTx.mockResolvedValue({ ok: true, signer: "owner-wallet", memo: buildMemo({ ...row, jenis: "utuh" }) });
    await expect(konfirmasiDistribusi({ data: input })).rejects.toThrow("sudah dikonfirmasi");
    expect(mocks.logAksi).not.toHaveBeenCalled();
  });
  it("rejects a memo from another nonce", async () => {
    mocks.from.mockReturnValue(query({ data: row }));
    mocks.fetchMemoTx.mockResolvedValue({ ok: true, signer: "owner-wallet", memo: buildMemo({ ...row, nonce: "other-nonce", jenis: "utuh" }) });
    await expect(konfirmasiDistribusi({ data: input })).rejects.toThrow("Transaksi di devnet tidak cocok");
    expect(mocks.logAksi).not.toHaveBeenCalled();
  });
  for (const jenis of ["utuh", "selisih"] as const) {
    it(`writes verified ${jenis} status and signature`, async () => {
      const nominal = jenis === "utuh" ? 750000 : 700000;
      const update = query({ data: { id: row.id }, error: null });
      mocks.from.mockReturnValueOnce(query({ data: row })).mockReturnValueOnce(update);
      mocks.fetchMemoTx.mockResolvedValue({ ok: true, signer: "owner-wallet", memo: buildMemo({ ...row, nominal, jenis }) });
      await konfirmasiDistribusi({ data: { ...input, jenis, nominal_diterima: nominal } });
      expect(update.update).toHaveBeenCalledWith(expect.objectContaining({
        status: jenis === "utuh" ? "diterima_utuh" : "selisih", nominal_diterima: nominal, tx_signature: "devnet-signature",
      }));
      expect(update.eq).toHaveBeenCalledWith("status", "menunggu");
      expect(mocks.logAksi).toHaveBeenCalledOnce();
    });
  }
});