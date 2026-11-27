# AidTrace — Dokumen Modul 6 (Penyempurnaan Prototype)

> Semua data adalah **dummy**, jaringan **Solana devnet**, tanpa dana nyata, tanpa private key / seed phrase / data pribadi nyata.

## 1. Audit proyek (6 pertanyaan)

| # | Pertanyaan | Jawaban |
|---|-----------|---------|
| 1 | Masalah | Penerima bantuan sulit membuktikan nominal yang benar-benar diterima; kuitansi dikendalikan penyalur. |
| 2 | Pengguna | Admin penyalur, penerima/orang tua, auditor/publik. |
| 3 | Solusi | Penerima menandatangani konfirmasi nominal dengan wallet; bukti dicatat di devnet; publik bisa memverifikasi. |
| 4 | Blockchain dipakai di | Memo devnet untuk konfirmasi (hash bersalt, tahap, status, nominal, nonce) dan anchor harian (Merkle root + kepala hash-chain log admin). |
| 5 | Keamanan data | Identitas wallet diverifikasi tanda tangan di server; RLS tanpa policy klien; audit publik tanpa nama/wallet/catatan; secret hanya di environment server. |
| 6 | Alur | Lihat bagian 2. |

## 2. Diagram alur sistem

```mermaid
flowchart TD
  A[Pengguna buka website] --> B[Connect Phantom devnet]
  B --> C[Server verifikasi tanda tangan login tweetnacl]
  C --> D{Role}
  D -->|Admin| E[Catat penerima dan distribusi]
  E --> F[Validasi zod lalu hash bersalt]
  F --> G[(Off-chain: Supabase + admin_log hash-chain)]
  D -->|Penerima| H[Lihat distribusi milik wallet sendiri]
  H --> I[Tanda tangan pesan + transaksi Memo devnet]
  I --> J[Server cek genesis hash devnet + 2 tanda tangan]
  J --> K[SQL atomik aidtrace_confirm]
  K --> L[(On-chain: memo devnet)]
  D -->|Publik| M[Halaman /audit tanpa login]
  M --> N[Verifikasi record dan Solana Explorer]
  M --> O[Asisten AI Groq: RAG + agent baca-saja]
  O --> N
```

## 3. Klasifikasi data

| Data | Lokasi | Alasan |
|------|--------|--------|
| Nama dummy, alamat dummy, no. HP dummy | Off-chain (Supabase) | Data pribadi, bisa berubah |
| Wallet penerima | Off-chain; tidak ada di audit publik | Mencegah pemetaan identitas |
| Hash distribusi (bersalt) | On-chain (memo) + off-chain | Bukti integritas |
| Nominal, tahap, status | Off-chain + on-chain (memo) | Operasional dan bukti |
| Nonce konfirmasi | Off-chain + on-chain | Anti-replay |
| Riwayat tindakan admin | Off-chain append-only hash-chain; anchor harian on-chain | Audit trail |
| Catatan bebas penerima | Off-chain, tidak tampil di audit publik | Bisa memuat data pribadi tak sengaja |
| Pertanyaan AI | Dikirim ke Groq (maks 500 karakter), **tidak disimpan** | Privasi; jangan isi data pribadi |
| `GROQ_API_KEY` | Environment server saja | Mencegah penyalahgunaan kuota |

## 4. Threat model sederhana

| Asset | Actor | Entry point | Threat | Impact | Mitigation | Evidence |
|-------|-------|-------------|--------|--------|------------|----------|
| Data penerima | User biasa | Server function admin | Mengakses data admin | Kebocoran data | `requireAdmin` di server, RLS tanpa policy klien | `acceptance-security.test.ts` |
| Konfirmasi | Penyerang | Request ulang | Replay signature | Konfirmasi ganda | Nonce sekali pakai + SQL atomik + signature unik | `confirmation-lifecycle.test.ts` |
| Jaringan | Penyerang | RPC palsu | Bukti dari non-devnet | Bukti palsu | Cek genesis hash devnet | `solana.ts` |
| Wallet pengguna | Phisher | Situs tiruan | Tanda tangan berbahaya | Aset hilang | Pesan jelas, banner anti-phishing, tanpa seed phrase | UI landing |
| API key Groq | Siapa saja | Repository / browser | Key bocor | Kuota habis | `.env` di `.gitignore`, key hanya server, tanpa `VITE_` | `.env.example` |
| Chat AI | Pengguna jahat | Kotak tanya | Prompt injection | AI melanggar aturan | Filter pola injeksi, system prompt, tool read-only, status dihitung kode | `ai-assistant.test.ts` |
| Chat AI | Pengguna jahat | Argumen tool | Model dikelabui memeriksa data lain | Kebocoran | Kunci dari model harus sama dengan kunci pengguna; hanya kolom publik | `aidtrace.ai.server.ts` |
| Kuota AI | Bot | Endpoint tanya | Spam | Biaya / kuota | Batas 10 pertanyaan/menit per klien, panjang maks 500, loop maks 5 putaran | `lewatBatas` |

## 5. Keamanan fitur AI (jawaban 7 pertanyaan modul)

- Prompt berbahaya: difilter pola injeksi dan diabaikan oleh system prompt.
- Data pengguna lain: agent hanya membaca kolom publik; tool tidak menerima wallet/nama.
- Aksi berbahaya: tidak ada tool yang menulis; backend AI tanpa wallet/keypair.
- Output = saran: UI menampilkan "Jawaban AI adalah saran, bukan keputusan".
- Batas topik: system prompt + RAG; tanpa catatan cocok, AI **tidak dipanggil**.
- Informasi tidak ada: "Maaf, informasi tersebut belum tersedia dalam basis pengetahuan sistem."
- Data sensitif: hanya pertanyaan teks dan id/hash publik yang dikirim ke Groq.

## 6. Test plan

| No | Skenario | Input | Hasil diharapkan | Status |
|----|----------|-------|------------------|--------|
| 1 | Buka website | - | Landing tampil | Otomatis (`app-routing.test.tsx`) |
| 2 | Connect Phantom | Klik Connect | Phantom muncul | Manual |
| 3 | Approve | Connect | Public key tampil | Manual |
| 4 | Disconnect | Klik Disconnect | Status belum terhubung | Manual |
| 5 | Fitur utama | Data valid | Berjalan | Manual (butuh Phantom devnet) |
| 6 | Input kosong | Field kosong | Validasi muncul | Otomatis (zod) |
| 7 | Akses tanpa otorisasi | Ubah URL/ID | Ditolak | Otomatis (`acceptance-security.test.ts`) |
| 8 | API gagal | Tanpa `GROQ_API_KEY` | Pesan error informatif | Manual |
| 9 | Data kosong | Tidak ada record | "Tidak ada record." | Manual |
| 10 | AI di luar topik | "Siapa presiden pertama?" | Menolak tanpa memanggil AI | Otomatis (`ai-assistant.test.ts`) |

## 7. Security checklist

- [x] Tidak ada field private key / seed phrase
- [x] Cluster dikunci devnet (genesis hash dicek)
- [x] Otorisasi di server untuk semua fungsi admin/penerima
- [x] Audit publik anonim tanpa catatan bebas
- [x] Replay dicegah (nonce + SQL atomik)
- [x] Secret hanya di env server; `.env` di `.gitignore`
- [x] Input AI divalidasi (panjang, karakter kunci)
- [x] AI read-only, tanpa wallet, loop dibatasi
- [x] Pembatas laju endpoint AI
- [ ] Pembatas laju bersama lintas instance (in-memory saat ini; perlu store bersama saat produksi)

## 8. Perbaikan yang dilakukan

| Kategori | Temuan | Perbaikan |
|----------|--------|-----------|
| Fungsional | Belum ada bantuan menjelaskan status/bukti | Asisten AI (Modul 5): RAG + agent read-only di `/audit` |
| UI/UX | Pengguna awam bingung arti SELISIH dan cara verifikasi | Kotak "Tanya Asisten AI" dengan sumber catatan dan jejak tool |
| Keamanan | Endpoint baru berisiko key bocor / spam / injeksi | Key hanya server, validasi zod, filter injeksi, rate limit, tool read-only |
| Dokumentasi | README tidak menjelaskan cara menjalankan | README diperbarui + dokumen ini |

## 9. AI usage log

| Tahap | Alat | Tujuan | Catatan |
|-------|------|--------|---------|
| Modul 5 | Antigravity (Claude) | Merancang asisten AI + RAG + agent | Diadaptasi ke TanStack Start `createServerFn` (bukan Express) sesuai aturan arsitektur proyek |
| Modul 6 | Antigravity (Claude) | Audit, threat model, dokumentasi, tes | Hasil ditinjau manual |
| Model runtime | Groq `openai/gpt-oss-20b` | Menjawab pertanyaan | Production, cepat, mendukung tool calling; ganti ke `openai/gpt-oss-120b` bila gagal memanggil tool |

## 10. Refleksi penggunaan AI

AI mempercepat penyusunan kode dan dokumen, tetapi tidak dipercaya menentukan status. Status, kepemilikan, dan keabsahan bukti dihitung kode dan blockchain. AI hanya menjelaskan. Batasannya: pencarian kata kunci bisa meleset untuk sinonim, model bisa salah menyambungkan informasi (karena itu jejak tool ditampilkan), dan pembatas laju in-memory belum cukup untuk produksi.

## 11. Link Solana Explorer

Belum ada konfirmasi devnet asli (lihat `roadmap.md`). Isi di sini setelah satu konfirmasi nyata: `https://explorer.solana.com/tx/<SIGNATURE>?cluster=devnet`.
