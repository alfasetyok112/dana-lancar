export type Role = "admin" | "penerima" | "publik";
export type StatusDistribusi = "dicatat" | "disalurkan" | "diterima" | "selisih" | "belum_dikonfirmasi";
export type StatusVerifikasi = "belum" | "terverifikasi";

export interface Penerima {
  id: string;
  nama_dummy: string;
  wallet_address: string;
  alamat_dummy: string | null;
  no_hp_dummy: string | null;
  status_verifikasi: StatusVerifikasi;
  created_at: string;
}

/** Distribution as shown outside the admin area: no recipient UUID, name, or wallet. */
export interface Distribusi {
  id: string;
  nonce: string;
  is_dummy: boolean;
  nominal: number;
  tahap: string;
  hash: string;
  status: StatusDistribusi;
  nominal_diterima: number | null;
  nominal_dilaporkan: number | null;
  disalurkan_at: string | null;
  nonce_used_at: string | null;
  catatan?: string | null;
  tx_signature: string | null;
  confirmed_at: string | null;
  created_at: string;
}

export interface DistribusiAdmin extends Distribusi {
  nama_dummy: string;
}

export interface AdminLog {
  id: string;
  actor_wallet: string;
  aksi: string;
  hash: string | null;
  detail: Record<string, string | number | boolean | null>;
  created_at: string;
}

export interface AuthPayload {
  wallet: string;
  message: string;
  signature: string;
}

export interface Statistik {
  total: number;
  dicatat: number;
  disalurkan: number;
  diterima: number;
  belum_dikonfirmasi: number;
  selisih: number;
  totalNominal: number;
  totalDiterima: number;
}

export interface Anchor {
  tanggal: string;
  batchHash: string;
  logHash: string;
  jumlah: number;
}
