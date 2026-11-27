import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import {
  anchorSchema,
  authSchema,
  distribusiSchema,
  konfirmasiSchema,
  penerimaSchema,
  tanyaAiSchema,
  walletSchema,
} from "@/schemas";
import { anchorMemo, buildMemo, fetchMemoTx } from "@/lib/solana";
import { canConfirm } from "@/lib/confirmation";
import { hashDistribusi, merkleRoot, randomSaltHex } from "@/lib/hash";
import type { AdminLog, Anchor, Distribusi, DistribusiAdmin, Penerima, Role, Statistik } from "@/types";

const PUBLIC_COLS =
  "id, nonce, is_dummy, nominal, tahap, hash, status, nominal_diterima, nominal_dilaporkan, disalurkan_at, nonce_used_at, tx_signature, confirmed_at, created_at";

function stats(rows: Distribusi[]): Statistik {
  return {
    total: rows.length,
    dicatat: rows.filter((r) => r.status === "dicatat").length,
    disalurkan: rows.filter((r) => r.status === "disalurkan").length,
    belum_dikonfirmasi: rows.filter((r) => r.status === "belum_dikonfirmasi").length,
    diterima: rows.filter((r) => r.status === "diterima").length,
    selisih: rows.filter((r) => r.status === "selisih").length,
    totalNominal: rows.reduce((s, r) => s + r.nominal, 0),
    totalDiterima: rows.reduce(
      (s, r) => s + (r.status === "diterima" ? r.nominal : (r.status === "selisih" ? (r.nominal_dilaporkan ?? 0) : 0)),
      0,
    ),
  };
}

export const getRole = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) => z.object({ wallet: walletSchema }).parse(d))
  .handler(async ({ data }): Promise<{ roles: Role[]; adminExists: boolean }> => {
    const { db } = await import("./aidtrace.server");
    const [admin, any, pen] = await Promise.all([
      db.from("admin_wallets").select("wallet").eq("wallet", data.wallet).maybeSingle(),
      db.from("admin_wallets").select("wallet", { count: "exact", head: true }),
      db.from("penerima").select("id").eq("wallet_address", data.wallet).maybeSingle(),
    ]);
    const roles: Role[] = [];
    if (admin.data) roles.push("admin");
    if (pen.data) roles.push("penerima");
    return { roles, adminExists: (any.count ?? 0) > 0 };
  });

export const claimAdmin = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) => authSchema.parse(d))
  .handler(async ({ data }) => {
    const { db, verifyWallet, logAksi } = await import("./aidtrace.server");
    const wallet = verifyWallet(data);
    const { count } = await db.from("admin_wallets").select("wallet", { count: "exact", head: true });
    if ((count ?? 0) > 0) throw new Error("Admin sudah ada");
    await db.from("admin_wallets").insert({ wallet });
    await logAksi(wallet, "klaim_admin_pertama", {});
    return { ok: true };
  });

export const adminListPenerima = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) => authSchema.parse(d))
  .handler(async ({ data }): Promise<Penerima[]> => {
    const { db, requireAdmin } = await import("./aidtrace.server");
    await requireAdmin(data);
    const { data: rows, error } = await db.from("penerima").select("*").order("created_at", { ascending: false });
    if (error) throw new Error(error.message);
    return rows;
  });

export const adminSavePenerima = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) => z.object({ auth: authSchema, penerima: penerimaSchema }).parse(d))
  .handler(async ({ data }) => {
    const { db, requireAdmin, logAksi } = await import("./aidtrace.server");
    const actor = await requireAdmin(data.auth);
    const { id, alamat_dummy, no_hp_dummy, ...rest } = data.penerima;
    const fields = { ...rest, alamat_dummy: alamat_dummy || null, no_hp_dummy: no_hp_dummy || null };
    const res = id
      ? await db.from("penerima").update(fields).eq("id", id).select("id").single()
      : await db.from("penerima").insert(fields).select("id").single();
    if (res.error) {
      throw new Error(res.error.code === "23505" ? "Wallet sudah terdaftar" : res.error.message);
    }
    await logAksi(actor, id ? "ubah_penerima" : "tambah_penerima", { penerima_id: res.data.id });
    return { id: res.data.id };
  });

export const adminCreateDistribusi = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) => z.object({ auth: authSchema, distribusi: distribusiSchema }).parse(d))
  .handler(async ({ data }) => {
    const { db, requireAdmin, logAksi } = await import("./aidtrace.server");
    const actor = await requireAdmin(data.auth);
    const { data: pen } = await db.from("penerima").select("id").eq("id", data.distribusi.penerima_id).maybeSingle();
    if (!pen) throw new Error("Penerima tidak ditemukan");
    const id = crypto.randomUUID();
    const salt = randomSaltHex();
    const hash = await hashDistribusi({ id, salt, ...data.distribusi });
    const { error } = await db.from("distribusi").insert({ id, salt, hash, ...data.distribusi });
    if (error) throw new Error(error.message);
    await logAksi(actor, "catat_distribusi", { distribusi_id: id, nominal: data.distribusi.nominal, tahap: data.distribusi.tahap });
    return { id, hash };
  });

export const adminDashboard = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) => authSchema.parse(d))
  .handler(async ({ data }): Promise<{ stats: Statistik; terbaru: DistribusiAdmin[]; log: AdminLog[] }> => {
    const { db, requireAdmin } = await import("./aidtrace.server");
    await requireAdmin(data);
    const [all, pen, log] = await Promise.all([
      db.from("distribusi_lifecycle").select(`${PUBLIC_COLS}, penerima_id`).order("created_at", { ascending: false }),
      db.from("penerima").select("id, nama_dummy"),
      db.from("admin_log").select("*").order("created_at", { ascending: false }).limit(15),
    ]);
    if (all.error) throw new Error(all.error.message);
    const rows = (all.data ?? []) as (Distribusi & { penerima_id: string })[];
    const nama = new Map((pen.data ?? []).map((p) => [p.id, p.nama_dummy]));
    return {
      stats: stats(rows),
      terbaru: rows.map(({ penerima_id, ...r }) => ({ ...r, nama_dummy: nama.get(penerima_id) ?? "-" })),
      log: (log.data ?? []).map((l) => ({ ...l, detail: (l.detail ?? {}) as AdminLog["detail"] })),
    };
  });

/** Only returns rows owned by the wallet that signed the login message (no IDOR via wallet/ID input). */
export const myDistribusi = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) => authSchema.parse(d))
  .handler(async ({ data }): Promise<Distribusi[]> => {
    const { db, verifyWallet } = await import("./aidtrace.server");
    const wallet = verifyWallet(data);
    const { data: pen } = await db.from("penerima").select("id").eq("wallet_address", wallet).maybeSingle();
    if (!pen) return [];
    const { data: rows } = await db
      .from("distribusi_lifecycle")
      .select(PUBLIC_COLS)
      .eq("penerima_id", pen.id)
      .order("created_at", { ascending: false });
    return (rows ?? []) as Distribusi[];
  });

export const adminMarkDisalurkan = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) => z.object({ auth: authSchema, id: z.string().uuid() }).parse(d))
  .handler(async ({ data }) => {
    const { db, requireAdmin } = await import("./aidtrace.server");
    const actor = await requireAdmin(data.auth);
    const { data: id, error } = await db.rpc("aidtrace_mark_disbursed", { p_id: data.id, p_actor: actor });
    if (error) throw new Error(error.message);
    return { id };
  });

export const adminPercepatWaktu = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) => authSchema.parse(d))
  .handler(async ({ data }) => {
    const { db, requireAdmin } = await import("./aidtrace.server");
    const actor = await requireAdmin(data);
    const { data: jumlah, error } = await db.rpc("aidtrace_accelerate_demo", { p_actor: actor });
    if (error) throw new Error(error.message);
    return { jumlah };
  });

/** Wallet consent and genuine devnet evidence are checked before the atomic owner-scoped write. */
export const konfirmasiDistribusi = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) => konfirmasiSchema.parse(d))
  .handler(async ({ data }) => {
    const { db, verifyWallet, verifyConfirmationSignature } = await import("./aidtrace.server");
    const wallet = verifyWallet(data.auth);
    const { data: rawRow, error: readError } = await db.from("distribusi_lifecycle")
      .select(`${PUBLIC_COLS}, penerima_id`).eq("id", data.distribusi_id).maybeSingle();
    if (readError) throw new Error(readError.message);
    if (!rawRow) throw new Error("Distribusi tidak ditemukan");
    const row = rawRow as Distribusi & { penerima_id: string };
    const { data: owner } = await db.from("penerima").select("wallet_address").eq("id", row.penerima_id).maybeSingle();
    if (owner?.wallet_address !== wallet) throw new Error("Wallet bukan pemilik distribusi ini");
    if (row.is_dummy) throw new Error("Record simulasi tidak dapat dikonfirmasi sebagai bukti on-chain");
    if (row.nonce_used_at || data.nonce !== row.nonce) throw new Error("Nonce sudah dipakai atau tidak cocok");
    if (!canConfirm(row as Distribusi)) throw new Error("Distribusi tidak disalurkan, sudah dikonfirmasi, atau batas 7 hari lewat");
    const nominal = data.jenis === "utuh" ? row.nominal : (data.nominal_dilaporkan ?? -1);
    if (data.jenis === "selisih" && (nominal < 0 || nominal === row.nominal)) throw new Error("Nominal laporan harus berbeda dari nominal tercatat");
    const expected = buildMemo({ id: row.id, hash: row.hash, tahap: row.tahap, jenis: data.jenis, nominal, nonce: row.nonce });
    verifyConfirmationSignature(wallet, expected, data.message_signature);
    let tx = await fetchMemoTx(data.tx_signature);
    for (let i = 0; i < 4 && !tx.memo; i++) {
      await new Promise((r) => setTimeout(r, 1500));
      tx = await fetchMemoTx(data.tx_signature);
    }
    if (!tx.ok || tx.memo !== expected || tx.signer !== wallet) throw new Error("Transaksi di devnet tidak cocok dengan distribusi ini");
    const { data: updated, error } = await db.rpc("aidtrace_confirm", {
      p_id: row.id, p_wallet: wallet, p_nonce: data.nonce, p_kind: data.jenis, p_amount: nominal,
      p_signature: data.tx_signature, p_message_signature: data.message_signature, p_note: data.catatan ?? "",
    });
    if (error) throw new Error(error.code === "23505" ? "Signature sudah pernah dipakai" : error.message);
    if (!updated) throw new Error("Distribusi ini sudah dikonfirmasi");
    return { ok: true };
  });

export const publicAudit = createServerFn({ method: "GET" }).handler(
  async (): Promise<{ rows: Distribusi[]; stats: Statistik }> => {
    const { db } = await import("./aidtrace.server");
    const { data, error } = await db.from("distribusi_lifecycle").select(PUBLIC_COLS).order("created_at", { ascending: false }).limit(500);
    if (error) throw new Error(error.message);
    const rows = (data ?? []) as Distribusi[];
    return { rows, stats: stats(rows) };
  },
);

async function hitungAnchor(tanggal: string): Promise<Anchor> {
  const { db } = await import("./aidtrace.server");
  const start = `${tanggal}T00:00:00.000Z`;
  const end = new Date(Date.parse(start) + 86_400_000).toISOString();
  const [dist, log] = await Promise.all([
    db.from("distribusi").select("hash").gte("created_at", start).lt("created_at", end).order("created_at").order("id"),
    db.from("admin_log").select("hash").order("created_at", { ascending: false }).order("id", { ascending: false }).limit(1).maybeSingle(),
  ]);
  const leaves = (dist.data ?? []).map((r) => r.hash);
  return { tanggal, batchHash: await merkleRoot(leaves), logHash: log.data?.hash ?? "GENESIS", jumlah: leaves.length };
}

/** Preview today's anchor (Merkle root of distribution hashes + admin-log chain head). */
export const adminAnchorPreview = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) => z.object({ auth: authSchema, tanggal: anchorSchema.shape.tanggal }).parse(d))
  .handler(async ({ data }): Promise<Anchor> => {
    const { requireAdmin } = await import("./aidtrace.server");
    await requireAdmin(data.auth);
    return hitungAnchor(data.tanggal);
  });

/** Stores an anchor after verifying the admin-signed memo transaction on devnet. */
export const adminSimpanAnchor = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) => anchorSchema.parse(d))
  .handler(async ({ data }) => {
    const { db, requireAdmin, logAksi } = await import("./aidtrace.server");
    const actor = await requireAdmin(data.auth);
    let tx = await fetchMemoTx(data.tx_signature);
    for (let i = 0; i < 4 && !tx.memo; i++) {
      await new Promise((r) => setTimeout(r, 1500));
      tx = await fetchMemoTx(data.tx_signature);
    }
    if (!tx.ok || tx.signer !== actor || !tx.memo?.startsWith(`AidTrace|anchor|devnet|${data.tanggal}|`)) {
      throw new Error("Transaksi anchor di devnet tidak cocok");
    }
    const parts = tx.memo.split("|");
    const jumlah = parts[4] ?? "0";
    const batchHash = parts[5] ?? "";
    const logHash = parts[6] ?? "";
    if (!batchHash || !logHash) throw new Error("Memo anchor tidak lengkap");
    const { error } = await db.from("anchor_harian").insert({
      tanggal: data.tanggal, batch_hash: batchHash, log_hash: logHash, jumlah_record: Number(jumlah),
      tx_signature: data.tx_signature, admin_wallet: actor,
    });
    if (error) throw new Error(error.code === "23505" ? "Signature sudah dipakai" : error.message);
    await logAksi(actor, "anchor_harian", { tanggal: data.tanggal, tx: data.tx_signature, batch_hash: batchHash });
    return { ok: true, memo: anchorMemo({ tanggal: data.tanggal, batchHash, logHash, jumlah: Number(jumlah) }) };
  });

/** Asisten AI publik (Groq). Hanya membaca basis pengetahuan dan data audit publik; kunci API tetap di server. */
export const tanyaAsisten = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) => tanyaAiSchema.parse(d))
  .handler(async ({ data }) => {
    const { jalankanAsisten } = await import("./aidtrace.ai.server");
    let klien = "anon";
    try {
      const { getRequestHeader } = await import("@tanstack/react-start/server");
      klien = getRequestHeader("x-forwarded-for")?.split(",")[0]?.trim() || getRequestHeader("cf-connecting-ip") || "anon";
    } catch { /* Tanpa konteks request, semua klien berbagi satu batas. */ }
    return jalankanAsisten({ pertanyaan: data.pertanyaan, kunci: data.kunci, klien });
  });
