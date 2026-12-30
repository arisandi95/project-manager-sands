# Spec: Project Manager (Domain, Server, Catatan, Google Calendar)

> Untuk Google AI Studio (Build mode). Kerjakan **per tahap** sesuai bagian 8. Selesaikan dan uji satu tahap sebelum lanjut.

## 1. Tujuan
Aplikasi web pribadi untuk mengelola proyek pembuatan website/aplikasi: data proyek, tanggal habis domain/server/SSL, catatan, dan pengingat Google Calendar.

UI berbahasa Indonesia, zona waktu `Asia/Jakarta`, mata uang IDR.

## 2. Tech Stack
| Bagian | Pilihan |
|---|---|
| Frontend | React + TypeScript + Tailwind |
| Server | Node.js (bawaan AI Studio), hanya sebagai perantara |
| Database | Google Sheets |
| Backend data dan Calendar | Google Apps Script web app (**sudah dibuat, jangan ditulis ulang**) |

**Penting:**
- **Tidak ada login.**
- **Jangan** pakai Firebase, Firestore, Google sign-in, atau integrasi Google Workspace bawaan AI Studio.
- **Jangan** membuat cron job atau sistem notifikasi sendiri. Pengingat ditangani Google Calendar.

## 3. Struktur Proyek
```
server/        proxy ke Apps Script, cek PIN
src/
  components/  AssetForm, AssetTable, ProjectCard, NoteEditor, StatusBadge
  pages/       Dashboard, Projects, ProjectDetail, Assets, Notes
  services/    api.ts
  utils/       date.ts, currency.ts
  types.ts
```

## 4. Koneksi ke Apps Script

### 4.1 Secrets (hanya di server)
- `APPS_SCRIPT_URL`: URL web app (berakhiran `/exec`)
- `APPS_SCRIPT_TOKEN`: token dari fungsi `setup()`
- `APP_PIN`: opsional. Kalau diisi, aplikasi meminta PIN dan server memeriksanya di setiap request, dengan batas percobaan. Kalau kosong, langsung terbuka.

URL dan token **tidak boleh** dikirim ke browser.

### 4.2 Kontrak API
Server mengirim `POST` berisi JSON ke `APPS_SCRIPT_URL` (ikuti redirect).

| action | field | hasil |
|---|---|---|
| `list` | | `{ projects, assets, notes }` |
| `save` | `entity`, `data` (tanpa `id` = baru) | data tersimpan |
| `delete` | `entity`, `id` | `{ id }` |
| `resync` | `id` (aset) | aset |

Setiap request menyertakan `token`. `entity`: `projects`, `assets`, `notes`.
Respons: `{ "ok": true, "data": ... }` atau `{ "ok": false, "error": "..." }`. Status HTTP selalu 200, jadi periksa `ok`.

### 4.3 Model data
- **projects**: `id`, `name`, `clientName`, `clientContact`, `status` (prospek | dikerjakan | live | maintenance | selesai), `url`, `repoUrl`, `createdAt`, `updatedAt`
- **assets**: `id`, `projectId`, `type` (domain | server | ssl | lainnya), `name`, `provider`, `expiryDate` (`YYYY-MM-DD`), `renewalCost` (angka), `billingCycle` (bulanan | tahunan), `autoRenew` (boolean), `calendarEventId`, `syncStatus` (synced | pending | error), `updatedAt`
- **notes**: `id`, `projectId` (boleh kosong), `title`, `content`, `pinned` (boolean), `updatedAt`

## 5. Modul

### 5.1 Dashboard
- Kartu ringkasan: proyek aktif, aset habis dalam 30 hari, aset sudah lewat, total biaya perpanjangan 30 hari ke depan.
- Daftar aset diurutkan dari yang paling dekat habis.
- Badge: **Lewat** (merah), **≤ 7 hari** (merah), **≤ 30 hari** (kuning), **Aman** (hijau).

### 5.2 Proyek
- Tambah, ubah, hapus, cari, filter status.
- Detail proyek berisi aset dan catatannya.
- Hapus proyek: minta konfirmasi (aset, catatan, dan event ikut terhapus).

### 5.3 Aset
- CRUD. Nama, tipe, dan tanggal habis wajib.
- Tombol **Sudah Diperpanjang**: majukan `expiryDate` sesuai `billingCycle` (bisa diedit), lalu `save`.
- Kalau `syncStatus` = `error`, tampilkan tombol **Sinkron Ulang** (`resync`).

### 5.4 Catatan
- Editor teks (Markdown), pencarian, pin.
- Peringatan: "Jangan simpan password atau API key di catatan."

### 5.5 Ekspor
- Tombol unduh semua data sebagai JSON.

## 6. Design Tokens
- Warna: primary `#4F46E5`, latar `#F8FAFC`, kartu `#FFFFFF`, teks `#0F172A`, aman `#16A34A`, peringatan `#D97706`, bahaya `#DC2626`
- Font Inter, radius 12px, spasi kelipatan 4px
- Sidebar di desktop, bottom navigation di HP, mobile-first

## 7. Aturan
- Tidak ada data dummy.
- Apps Script agak lambat (beberapa detik): wajib ada status loading dan tombol simpan dinonaktifkan saat proses, supaya tidak dobel.
- Setiap halaman punya pesan error dan empty state.
- Tanggal ditampilkan format Indonesia (contoh: 30 Desember 2026).

## 8. Tahapan
1. Server proxy, `api.ts`, CRUD proyek.
2. CRUD aset, dashboard, badge, sinkron ulang.
3. Catatan, ekspor, PIN opsional, perapian tampilan.

## 9. Definition of Done
- [ ] Data muncul di Google Sheet dan tetap ada setelah refresh
- [ ] Token dan URL Apps Script tidak terlihat di browser
- [ ] Tambah aset memunculkan 1 event di Calendar dengan 5 pengingat
- [ ] Ubah aset tidak membuat event ganda
- [ ] Hapus aset menghapus event
- [ ] Tampilan nyaman di HP (lebar 360px)
