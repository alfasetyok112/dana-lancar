import { z } from "zod";

// Shared by browser forms and server functions.
export const walletSchema = z
  .string()
  .trim()
  .regex(/^[1-9A-HJ-NP-Za-km-z]{32,44}$/, "Alamat wallet Solana tidak valid");

export const TAHAP = ["Tahap 1", "Tahap 2", "Tahap 3"] as const;

export const authSchema = z.object({
  wallet: walletSchema,
  message: z.string().min(10).max(500),
  signature: z.string().min(40).max(120),
});

export const penerimaSchema = z.object({
  id: z.string().uuid().optional(),
  nama_dummy: z.string().trim().min(2, "Nama minimal 2 huruf").max(60),
  wallet_address: walletSchema,
  alamat_dummy: z.string().trim().max(120).optional(),
  no_hp_dummy: z.string().trim().max(20).regex(/^[0-9+ -]*$/, "No. HP hanya angka").optional(),
  status_verifikasi: z.enum(["belum", "terverifikasi"]),
});
export type PenerimaInput = z.infer<typeof penerimaSchema>;

export const distribusiSchema = z.object({
  penerima_id: z.string().uuid("Pilih penerima"),
  nominal: z.number().int("Nominal harus bulat").positive("Nominal harus lebih dari 0").max(1_000_000_000),
  tahap: z.enum(TAHAP),
});
export type DistribusiInput = z.infer<typeof distribusiSchema>;

export const laporSchema = z.object({
  nominal_diterima: z.number().int().min(0, "Nominal tidak boleh minus").max(1_000_000_000),
  catatan: z.string().trim().max(280, "Catatan maksimal 280 huruf"),
});

export const konfirmasiSchema = z.object({
  auth: authSchema,
  nonce: z.string().min(1).max(100),
  message_signature: z.string().min(40).max(120),
  distribusi_id: z.string().uuid(),
  tx_signature: z.string().min(40).max(120),
  jenis: z.enum(["utuh", "selisih"]),
  nominal_dilaporkan: z.number().int().min(0).max(1_000_000_000).optional(),
  catatan: z.string().trim().max(280).optional(),
});

export const tanyaAiSchema = z.object({
  pertanyaan: z.string().trim().min(3, "Pertanyaan wajib diisi").max(500, "Pertanyaan maksimal 500 karakter"),
  // Opsional: id (min 8 karakter), hash, atau signature record publik untuk dicek agent.
  kunci: z
    .string()
    .trim()
    .regex(/^[0-9A-Za-z-]{8,100}$/, "Kunci hanya huruf, angka, dan tanda hubung (8-100 karakter)")
    .optional(),
});
export type TanyaAiInput = z.infer<typeof tanyaAiSchema>;

export const anchorSchema = z.object({
  auth: authSchema,
  tanggal: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  tx_signature: z.string().min(40).max(120),
});
