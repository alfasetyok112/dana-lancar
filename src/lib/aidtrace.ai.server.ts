// SERVER ONLY. Memegang GROQ_API_KEY. Jangan diimpor dari kode browser.
// Agent bersifat read-only: tidak ada wallet, keypair, atau tool yang menulis data.
import { db } from "./aidtrace.server";
import { buildMemo, buildMemoV1, cocokId, explorerTx, fetchMemoTx, shortId } from "./solana";
import {
  PESAN_BELUM_ADA,
  PESAN_DITOLAK,
  SYSTEM_PROMPT,
  cariCatatan,
  susunKonteks,
  terdugaInjeksi,
  type Catatan,
} from "./ai-knowledge";
import type { Distribusi } from "@/types";

const GROQ_URL = "https://api.groq.com/openai/v1/chat/completions";
const MODEL_DEFAULT = "openai/gpt-oss-20b";
const MAKS_PUTARAN = 5;
const BATAS_PER_MENIT = 10;

export interface JejakTool {
  tool: string;
  output: string;
}
export interface HasilAsisten {
  jawaban: string;
  sumber: { id: string; judul: string }[];
  jejak: JejakTool[];
  dariAI: boolean;
}

/** Pembatas sederhana per klien (in-memory). Untuk produksi ganti dengan penyimpanan bersama. */
const riwayat = new Map<string, number[]>();
export function lewatBatas(klien: string, sekarang = Date.now()): boolean {
  const jendela = (riwayat.get(klien) ?? []).filter((t) => sekarang - t < 60_000);
  if (jendela.length >= BATAS_PER_MENIT) {
    riwayat.set(klien, jendela);
    return true;
  }
  jendela.push(sekarang);
  riwayat.set(klien, jendela);
  if (riwayat.size > 1000) for (const k of riwayat.keys()) { riwayat.delete(k); break; }
  return false;
}

interface PesanChat {
  role: "system" | "user" | "assistant" | "tool";
  content: string | null;
  tool_calls?: { id: string; type: "function"; function: { name: string; arguments: string } }[];
  tool_call_id?: string;
  name?: string;
}
interface BalasanGroq {
  choices?: { message?: PesanChat }[];
  error?: { message?: string };
}

const TOOLS = [
  {
    type: "function",
    function: {
      name: "cek_record_audit",
      description: "Cek satu record distribusi publik dan bukti memonya di Solana devnet. Hanya baca.",
      parameters: {
        type: "object",
        properties: { kunci: { type: "string", description: "ID (min 8 karakter), hash, atau signature transaksi dari pesan pengguna" } },
        required: ["kunci"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "cari_pengetahuan_lokal",
      description: "Cari catatan basis pengetahuan AidTrace berdasarkan kata kunci.",
      parameters: {
        type: "object",
        properties: { kata_kunci: { type: "string" } },
        required: ["kata_kunci"],
      },
    },
  },
] as const;

/** Mengembalikan hanya kolom publik. Tanpa nama, wallet, atau catatan bebas. */
async function cekRecordAudit(kunci: string): Promise<Record<string, unknown>> {
  const { data, error } = await db
    .from("distribusi_lifecycle")
    .select("id, nonce, is_dummy, nominal, tahap, hash, status, nominal_dilaporkan, tx_signature, confirmed_at")
    .order("created_at", { ascending: false })
    .limit(500);
  if (error) return { error: "Data audit tidak dapat dibaca." };
  const rows = (data ?? []) as unknown as Distribusi[];
  const r = rows.find((x) => cocokId(x.id, kunci) || x.hash === kunci || x.tx_signature === kunci);
  if (!r) return { ditemukan: false };
  const dasar = {
    ditemukan: true,
    id_pendek: shortId(r.id),
    tahap: r.tahap,
    nominal: r.nominal,
    status: r.status,
    data_dummy: r.is_dummy,
    nominal_dilaporkan: r.status === "selisih" ? r.nominal_dilaporkan : null,
  };
  if (!r.tx_signature) return { ...dasar, tercatat_onchain: false, catatan: r.is_dummy ? "Simulasi, bukan bukti on-chain." : "Belum ada bukti on-chain." };
  try {
    const tx = await fetchMemoTx(r.tx_signature);
    const base = {
      id: r.id,
      hash: r.hash,
      jenis: r.status === "selisih" ? ("selisih" as const) : ("utuh" as const),
      nominal: r.status === "selisih" ? (r.nominal_dilaporkan ?? 0) : r.nominal,
    };
    const cocok = tx.memo === buildMemo({ ...base, tahap: r.tahap, nonce: r.nonce }) || tx.memo === buildMemoV1(base);
    return { ...dasar, tercatat_onchain: tx.ok, memo_cocok: cocok, explorer: explorerTx(r.tx_signature) };
  } catch {
    return { ...dasar, error: "Devnet tidak dapat diperiksa saat ini." };
  }
}

function parseArgs(raw: string): Record<string, unknown> {
  try {
    const v: unknown = JSON.parse(raw);
    return typeof v === "object" && v !== null ? (v as Record<string, unknown>) : {};
  } catch {
    return {};
  }
}

async function jalankanTool(nama: string, rawArgs: string, kunciUser: string | undefined, terpakai: Map<string, Catatan>): Promise<unknown> {
  const args = parseArgs(rawArgs);
  if (nama === "cek_record_audit") {
    const kunci = typeof args["kunci"] === "string" ? args["kunci"].trim() : "";
    // Argumen dari model dicek ulang: harus sama dengan kunci yang diketik pengguna.
    if (!kunciUser || kunci !== kunciUser) return { error: "Kunci berbeda dengan yang diberikan pengguna. Pakai kunci dari pesan pengguna." };
    return cekRecordAudit(kunci);
  }
  if (nama === "cari_pengetahuan_lokal") {
    const kata = typeof args["kata_kunci"] === "string" ? args["kata_kunci"].slice(0, 200) : "";
    const hasil = cariCatatan(kata);
    hasil.forEach((c) => terpakai.set(c.id, c));
    return { catatan: susunKonteks(hasil) || PESAN_BELUM_ADA };
  }
  return { error: "Tool tidak dikenal." };
}

async function panggilGroq(apiKey: string, model: string, messages: PesanChat[]): Promise<PesanChat> {
  const res = await fetch(GROQ_URL, {
    method: "POST",
    headers: { "content-type": "application/json", authorization: `Bearer ${apiKey}` },
    body: JSON.stringify({
      model,
      messages,
      tools: TOOLS,
      tool_choice: "auto",
      temperature: 0.2,
      max_completion_tokens: 1024,
      reasoning_effort: "low",
    }),
    signal: AbortSignal.timeout(30_000),
  });
  const json = (await res.json().catch(() => ({}))) as BalasanGroq;
  if (res.status === 429) throw new Error("Kena batas pemakaian Groq. Tunggu sebentar lalu coba lagi.");
  if (res.status === 401 || res.status === 403) throw new Error("API key Groq salah atau belum diisi di server.");
  if (!res.ok) throw new Error(`Groq menolak permintaan: ${json.error?.message ?? res.status}`);
  const msg = json.choices?.[0]?.message;
  if (!msg) throw new Error("Groq tidak mengirim jawaban.");
  return msg;
}

export async function jalankanAsisten(p: { pertanyaan: string; kunci?: string | undefined; klien: string }): Promise<HasilAsisten> {
  const kosong = (jawaban: string): HasilAsisten => ({ jawaban, sumber: [], jejak: [], dariAI: false });
  if (terdugaInjeksi(p.pertanyaan)) return kosong(PESAN_DITOLAK);

  // RAG: tanpa catatan yang cocok dan tanpa record yang diminta, AI tidak dipanggil sama sekali.
  const awal = cariCatatan(p.pertanyaan);
  if (awal.length === 0 && !p.kunci) return kosong(PESAN_BELUM_ADA);

  if (lewatBatas(p.klien)) throw new Error("Terlalu banyak pertanyaan. Coba lagi dalam satu menit.");
  const apiKey = process.env["GROQ_API_KEY"];
  if (!apiKey) throw new Error("Asisten AI belum dikonfigurasi: GROQ_API_KEY belum diisi di server.");
  const model = process.env["GROQ_MODEL"] || MODEL_DEFAULT;

  const terpakai = new Map<string, Catatan>(awal.map((c) => [c.id, c]));
  const jejak: JejakTool[] = [];
  const pesan: PesanChat[] = [
    { role: "system", content: `${SYSTEM_PROMPT}\n\nCATATAN:\n${susunKonteks(awal) || "(belum ada catatan yang cocok)"}` },
    { role: "user", content: p.kunci ? `${p.pertanyaan}\n\nKunci record: ${p.kunci}` : p.pertanyaan },
  ];

  for (let i = 0; i < MAKS_PUTARAN; i++) {
    const balasan = await panggilGroq(apiKey, model, pesan);
    if (!balasan.tool_calls?.length) {
      const sumber = [...terpakai.values()]
        .filter((c) => (balasan.content ?? "").includes(`[${c.id}]`))
        .map((c) => ({ id: c.id, judul: c.judul }));
      return { jawaban: (balasan.content ?? "").trim() || PESAN_BELUM_ADA, sumber, jejak, dariAI: true };
    }
    pesan.push({ role: "assistant", content: balasan.content ?? null, tool_calls: balasan.tool_calls });
    for (const tc of balasan.tool_calls) {
      let output: unknown;
      try {
        output = await jalankanTool(tc.function.name, tc.function.arguments, p.kunci, terpakai);
      } catch {
        output = { error: "Tool gagal dijalankan." };
      }
      jejak.push({ tool: tc.function.name, output: JSON.stringify(output) ?? "" });
      pesan.push({ role: "tool", tool_call_id: tc.id, name: tc.function.name, content: JSON.stringify(output) });
    }
  }
  return { jawaban: "Agent berhenti karena terlalu banyak langkah. Coba pertanyaan yang lebih spesifik.", sumber: [], jejak, dariAI: true };
}
