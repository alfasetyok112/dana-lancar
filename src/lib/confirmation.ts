import type { Distribusi, StatusDistribusi } from '@/types';

export const CONFIRMATION_DAYS = 7;
export const STATUS_VALUES = ['dicatat', 'disalurkan', 'diterima', 'selisih', 'belum_dikonfirmasi'] as const;

export function effectiveStatus(status: StatusDistribusi, disalurkanAt: string | null, now = Date.now()): StatusDistribusi {
  return status === 'disalurkan' && disalurkanAt && Date.parse(disalurkanAt) + CONFIRMATION_DAYS * 86400000 <= now
    ? 'belum_dikonfirmasi' : status;
}

export function canConfirm(row: Pick<Distribusi, 'status' | 'disalurkan_at' | 'is_dummy' | 'nonce_used_at'>, now = Date.now()): boolean {
  return !row.is_dummy && !row.nonce_used_at && !!row.disalurkan_at && effectiveStatus(row.status, row.disalurkan_at, now) === 'disalurkan';
}