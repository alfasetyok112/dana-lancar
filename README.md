# Dana Lancar

## 1. TECH STACK (WAJIB)
- Bahasa pemrograman: TypeScript saja (file .ts / .tsx). Jangan buat file .js atau .jsx.
- Framework UI: React (function component + hooks) dengan Vite. Jangan pakai Next.js, Vue, atau framework lain.
- TypeScript mode strict ("strict": true). Hindari tipe `any`; definisikan interface/type untuk semua entitas (Penerima, Distribusi, AdminLog, Role, StatusDistribusi).
- Styling: Tailwind CSS + shadcn/ui
- Solana: @solana/web3.js, @solana/wallet-adapter-react, wallet-adapter-react-ui, wallet-adapter-wallets (Phantom, Solflare). Cluster dikunci ke devnet.
- Validasi: zod (skema dibagi untuk client dan Edge Function)
- Backend: Supabase (PostgreSQL + Row-Level Security + Edge Functions, ditulis dalam TypeScript). Secret hanya di Supabase secrets / environment variable.
- Struktur folder: src/components, src/pages, src/hooks, src/lib (solana.ts, hash.ts, supabase.ts), src/types, src/schemas
- Seluruh teks UI dalam Bahasa Indonesia yang sederhana.
- Desain: bersih, terpercaya, mobile-first, warna biru/hijau, tombol besar, kontras tinggi.

## 2. MASALAH & TUJUAN
Penerima bantuan sulit membuktikan berapa dana yang benar-benar diterima karena kuitansi kertas/spreadsheet dikendalikan pihak penyalur yang berpotensi memotong dana. AidTrace mencatat tanda tangan wallet penerima, nominal, tahap, dan timestamp di blockchain sehingga selisih dapat diperiksa auditor tanpa membuka data pribadi.

## 3. TIGA ROLE
1. Admin Penyalur (operator sekolah/kampus): mencatat penyaluran, melihat status konfirmasi.
2. Penerima/Orang Tua: melihat distribusi miliknya, konfirmasi satu langkah, lapor selisih.
3. Auditor/Publik: memeriksa penyaluran tanpa login dan tanpa melihat identitas.

## 4. LIMA FITUR (jangan tambah fitur lain)
- F-01 Connect wallet devnet & role-based access (TIDAK PERNAH meminta seed phrase / private key)
- F-02 Manajemen penerima dummy (pakai UUID, BUKAN NIK) & status verifikasi
- F-03 Pencatatan distribusi (nominal, tahap)
- F-04 Konfirmasi bertanda tangan wallet; jika nominal tidak sesuai ditandai "SELISIH"
- F-05 Dashboard, statistik, audit trail & halaman audit publik

## 5. TUJUH HALAMAN
1. `/` Landing + Connect Wallet: penjelasan singkat, tombol connect, banner "Mode Devnet – Data Dummy", peringatan anti-phishing: "AidTrace tidak pernah meminta seed phrase."
2. `/admin` Dashboard Admin: kartu statistik (total distribusi, dikonfirmasi, SELISIH, menunggu), grafik status, tabel distribusi terbaru. (F-05)
3. `/admin/penerima` Kelola Penerima: tabel + form tambah/ubah penerima dummy (UUID otomatis, nama dummy, status verifikasi, wallet address). Jangan ada field NIK sungguhan. (F-02)
4. `/admin/distribusi` Catat Distribusi: form pilih penerima (via UUID), nominal (Rupiah), tahap (mis. Tahap 1/2/3), lalu simpan. Sistem membuat distribusi_id, salt acak, dan hash bersalt. (F-03)
5. `/penerima` Distribusi Saya: daftar distribusi untuk wallet yang terhubung, dengan status Menunggu / Diterima Utuh / SELISIH. Tombol besar "Saya Terima Utuh" dan "Nominal Tidak Sesuai". Konfirmasi memunculkan dialog ringkasan (nominal, tahap, jaringan devnet) sebelum wallet menandatangani. (F-04)
6. `/penerima/lapor` Lapor Selisih: input nominal yang benar-benar diterima + catatan singkat, lalu tanda tangan wallet; status menjadi SELISIH.
7. `/audit` Halaman Audit Publik (tanpa login): tabel record anonim (UUID pendek, tahap, nominal, status, timestamp, signature, hash), filter status/tahap, tombol "Verifikasi di Solana Explorer" (link ke explorer dengan ?cluster=devnet), statistik agregat, dan fitur verifikasi satu record < 1 menit. (F-05)

## 6. ALUR UTAMA
Admin catat distribusi (UUID, nominal, tahap) → Penerima connect wallet & lihat distribusi → Apakah nominal sesuai?
- Ya: tanda tangani "diterima utuh"
- Tidak: tanda tangani nominal aktual → status SELISIH
→ Bukti tercatat di Solana devnet → Auditor verifikasi di halaman audit & explorer.

This project was built with [Lovable](https://lovable.dev).

## Menjalankan proyek

Prasyarat: Node.js 20.6+ dan Phantom (mode Devnet).

```sh
npm i
cp .env.example .env     # isi nilai Supabase (otomatis dari Lovable Cloud)
npm run dev              # http://localhost:8080 atau port yang ditampilkan Vite
npm test                 # unit test
```

### Asisten AI (Groq)

Kotak "Tanya Asisten AI" ada di `/audit`: RAG kata kunci atas `src/lib/ai-knowledge.ts` + agent baca-saja yang bisa mengecek record publik ke devnet.

1. Buat API key di <https://console.groq.com> (kedaluwarsa 30/90 hari).
2. Isi `GROQ_API_KEY=...` di `.env` (hanya server; jangan pakai awalan `VITE_`, jangan commit, jangan tempel ke chat).
3. Opsional: `GROQ_MODEL=openai/gpt-oss-120b` bila model default gagal memanggil tool.

Tanpa key, pertanyaan di luar basis pengetahuan tetap dijawab otomatis tanpa memanggil AI; pertanyaan lain menampilkan pesan konfigurasi.
Batas AI: hanya menjelaskan, tidak memvonis, tidak menandatangani, tidak menyimpan chat.

### Dokumentasi Modul 6

Diagram alur, klasifikasi data, threat model, security checklist, test plan, daftar perbaikan, dan AI usage log: [docs/MODUL-6.md](docs/MODUL-6.md).


## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/f2e82eea-c70a-4761-bd76-f42df22a4ee4).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
