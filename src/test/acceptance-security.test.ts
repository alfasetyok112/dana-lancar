import { beforeEach, describe, expect, it, vi } from 'vitest';
const mocks = vi.hoisted(() => ({ from: vi.fn(), rpc: vi.fn(), verifyWallet: vi.fn(), requireAdmin: vi.fn(), logAksi: vi.fn(), verifyConfirmationSignature: vi.fn(), fetchMemoTx: vi.fn() }));
vi.mock('@tanstack/react-start', () => ({ createServerFn: () => {
  const b = { inputValidator: (_v: unknown) => b, handler: (h: (input: { data: unknown }) => unknown) => h }; return b;
} }));
vi.mock('@/lib/aidtrace.server', () => ({ ...mocks, db: { from: mocks.from, rpc: mocks.rpc } }));
vi.mock('@/lib/solana', async (original) => ({ ...await original<typeof import('@/lib/solana')>(), fetchMemoTx: mocks.fetchMemoTx }));
import { adminMarkDisalurkan, adminPercepatWaktu, konfirmasiDistribusi, myDistribusi } from '@/lib/aidtrace.functions';
import { buildMemo } from '@/lib/solana';
function query(result: unknown) {
  const q = { select: vi.fn(() => q), eq: vi.fn(() => q), order: vi.fn(() => Promise.resolve(result)), maybeSingle: vi.fn(() => Promise.resolve(result)) }; return q;
}
const row = { id: 'distribution-1', penerima_id: 'recipient-1', nominal: 750000, tahap: 'Tahap 2', hash: 'salted-hash', nonce: 'nonce-1', nonce_used_at: null, status: 'disalurkan', is_dummy: false, disalurkan_at: new Date().toISOString() };
const auth = { wallet: 'owner-wallet', message: 'signed-login', signature: 'signed-message' };
const input = { auth, distribusi_id: row.id, nonce: row.nonce, message_signature: 'message-signature', tx_signature: 'devnet-signature', jenis: 'utuh' as const };
function owned(r: Omit<typeof row, 'nonce_used_at'> & { nonce_used_at: string | null } = row) { mocks.from.mockReturnValueOnce(query({ data: r })).mockReturnValueOnce(query({ data: { wallet_address: 'owner-wallet' } })); }
beforeEach(() => { vi.resetAllMocks(); mocks.verifyWallet.mockReturnValue('owner-wallet'); });
describe('F-04 security boundaries', () => {
  it('reads only distributions belonging to the signed wallet', async () => {
    const recipient = query({ data: { id: 'recipient-1' } }); const distributions = query({ data: [{ id: 'owned-distribution' }] });
    mocks.from.mockReturnValueOnce(recipient).mockReturnValueOnce(distributions);
    expect(await myDistribusi({ data: auth })).toEqual([{ id: 'owned-distribution' }]);
    expect(recipient.eq).toHaveBeenCalledWith('wallet_address', 'owner-wallet');
    expect(distributions.eq).toHaveBeenCalledWith('penerima_id', 'recipient-1');
  });
  it('rejects a different owner before message and transaction checks', async () => {
    mocks.verifyWallet.mockReturnValue('attacker'); owned();
    await expect(konfirmasiDistribusi({ data: input })).rejects.toThrow('Wallet bukan pemilik');
    expect(mocks.fetchMemoTx).not.toHaveBeenCalled(); expect(mocks.rpc).not.toHaveBeenCalled();
  });
  it('rejects reused nonces before looking up a transaction', async () => {
    owned({ ...row, nonce_used_at: row.disalurkan_at });
    await expect(konfirmasiDistribusi({ data: input })).rejects.toThrow('Nonce sudah dipakai');
    expect(mocks.fetchMemoTx).not.toHaveBeenCalled();
  });
  it('rejects substituted nonces', async () => {
    owned(); await expect(konfirmasiDistribusi({ data: { ...input, nonce: 'other' } })).rejects.toThrow('Nonce');
    expect(mocks.rpc).not.toHaveBeenCalled();
  });
  it('rejects confirmation after seven days', async () => {
    owned({ ...row, disalurkan_at: new Date(Date.now() - 7 * 86400000).toISOString() });
    await expect(konfirmasiDistribusi({ data: input })).rejects.toThrow('7 hari'); expect(mocks.rpc).not.toHaveBeenCalled();
  });
  it('rejects a recorded distribution before disbursement', async () => {
    owned({ ...row, status: 'dicatat' }); await expect(konfirmasiDistribusi({ data: input })).rejects.toThrow('tidak disalurkan');
  });
  it('rejects an invalid signed message before submitting any write', async () => {
    owned(); mocks.verifyConfirmationSignature.mockImplementation(() => { throw new Error('Tanda tangan konfirmasi tidak valid'); });
    await expect(konfirmasiDistribusi({ data: input })).rejects.toThrow('Tanda tangan'); expect(mocks.rpc).not.toHaveBeenCalled();
  });
  it('rejects a transaction whose memo carries another nonce', async () => {
    owned(); mocks.fetchMemoTx.mockResolvedValue({ ok: true, signer: 'owner-wallet', memo: buildMemo({ ...row, nonce: 'other', jenis: 'utuh' }) });
    await expect(konfirmasiDistribusi({ data: input })).rejects.toThrow('Transaksi di devnet tidak cocok'); expect(mocks.rpc).not.toHaveBeenCalled();
  });
  it('does not report a competing replay as success', async () => {
    owned(); mocks.fetchMemoTx.mockResolvedValue({ ok: true, signer: 'owner-wallet', memo: buildMemo({ ...row, jenis: 'utuh' }) });
    mocks.rpc.mockResolvedValue({ data: null, error: { message: 'Nonce sudah dipakai' } });
    await expect(konfirmasiDistribusi({ data: input })).rejects.toThrow('Nonce sudah dipakai'); expect(mocks.logAksi).not.toHaveBeenCalled();
  });
  for (const jenis of ['utuh', 'selisih'] as const) it(`sends verified ${jenis} amount to the atomic owner-scoped mutation`, async () => {
    owned(); const nominal = jenis === 'utuh' ? 750000 : 700000; const memo = buildMemo({ ...row, nominal, jenis });
    mocks.fetchMemoTx.mockResolvedValue({ ok: true, signer: 'owner-wallet', memo }); mocks.rpc.mockResolvedValue({ data: row.id, error: null });
    expect(await konfirmasiDistribusi({ data: { ...input, jenis, nominal_dilaporkan: nominal } })).toEqual({ ok: true });
    expect(mocks.verifyConfirmationSignature).toHaveBeenCalledWith('owner-wallet', memo, 'message-signature');
    expect(mocks.rpc).toHaveBeenCalledWith('aidtrace_confirm', expect.objectContaining({ p_wallet: 'owner-wallet', p_nonce: 'nonce-1', p_kind: jenis, p_amount: nominal, p_signature: 'devnet-signature' }));
  });
  it('requires signed admin authorization for marking disbursement', async () => {
    mocks.requireAdmin.mockRejectedValue(new Error('Wallet ini bukan admin'));
    await expect(adminMarkDisalurkan({ data: { auth, id: row.id } })).rejects.toThrow('bukan admin'); expect(mocks.rpc).not.toHaveBeenCalled();
  });
  it('runs demo acceleration only through the authorized SQL operation', async () => {
    mocks.requireAdmin.mockResolvedValue('admin'); mocks.rpc.mockResolvedValue({ data: 2, error: null });
    expect(await adminPercepatWaktu({ data: auth })).toEqual({ jumlah: 2 }); expect(mocks.rpc).toHaveBeenCalledWith('aidtrace_accelerate_demo', { p_actor: 'admin' });
  });
});