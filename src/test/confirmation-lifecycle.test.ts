import { describe, expect, it } from 'vitest';
import { canConfirm, effectiveStatus, STATUS_VALUES } from '@/lib/confirmation';

const start = '2026-10-01T12:00:00.000Z';
describe('F-04 lifecycle rules', () => {
  it('uses exactly the five requested statuses', () => {
    expect(STATUS_VALUES).toEqual(['dicatat', 'disalurkan', 'diterima', 'selisih', 'belum_dikonfirmasi']);
  });
  it('expires exactly seven days after disbursement, not before', () => {
    expect(effectiveStatus('disalurkan', start, Date.parse('2026-10-08T11:59:59.999Z'))).toBe('disalurkan');
    expect(effectiveStatus('disalurkan', start, Date.parse('2026-10-08T12:00:00.000Z'))).toBe('belum_dikonfirmasi');
  });
  it('does not expire recorded or confirmed distributions', () => {
    for (const status of ['dicatat', 'diterima', 'selisih'] as const) {
      expect(effectiveStatus(status, start, Date.parse('2026-10-20T12:00:00Z'))).toBe(status);
    }
  });
  it('only allows unused, real, disbursed distributions within the deadline', () => {
    const row = { status: 'disalurkan' as const, disalurkan_at: start, is_dummy: false, nonce_used_at: null };
    const now = Date.parse('2026-10-02T12:00:00Z');
    expect(canConfirm(row, now)).toBe(true);
    expect(canConfirm({ ...row, nonce_used_at: start }, now)).toBe(false);
    expect(canConfirm({ ...row, is_dummy: true }, now)).toBe(false);
    expect(canConfirm({ ...row, status: 'dicatat' }, now)).toBe(false);
    expect(canConfirm(row, Date.parse('2026-10-08T12:00:00Z'))).toBe(false);
  });
});