# SIKD Mobile — Sistem Informasi Kinerja Dekan

Aplikasi mobile **Sistem Informasi Kinerja Dekan (SIKD)** berbasis **React Native (Expo + TypeScript)** dengan arsitektur **modular** sehingga menu dan fitur dapat terus dikembangkan secara terpisah.

## Arsitektur Modular

```text
sikd-mobile/
├── App.tsx
└── src/
    ├── core/                  # Kontrak modul, registry, theme, dan komponen UI bersama
    │   ├── moduleTypes.ts
    │   ├── moduleRegistry.ts
    │   ├── theme.ts
    │   └── components/
    ├── shell/                 # Dashboard dinamis & router modul
    │   ├── DashboardScreen.tsx
    │   └── AppShell.tsx
    └── modules/               # Semua fitur/menu berdiri sendiri di sini
        ├── index.ts           # Registrasi modul aktif
        └── manajemen-rapat/   # Modul utama: Manajemen Rapat
            ├── index.ts
            ├── types.ts
            ├── store.tsx
            ├── ManajemenRapatScreen.tsx
            └── screens/
                ├── UndanganRapatTab.tsx
                ├── DaftarHadirTab.tsx
                ├── FotoRapatTab.tsx
                └── NotulensiRapatTab.tsx
```

## Modul yang Tersedia

1. **Manajemen Rapat** (`src/modules/manajemen-rapat`)
   - **Undangan Rapat**: daftar undangan, filter status (`Terjadwal`, `Berlangsung`, `Selesai`), buat undangan baru, dan ubah status rapat.
   - **Daftar Hadir Rapat**: rekap kehadiran (`Hadir`, `Izin`, `Tidak Hadir`), tambah peserta, dan check-in.
   - **Foto Rapat**: unggah dokumentasi foto rapat dari galeri atau simulasi foto beserta keterangan.
   - **Notulensi Rapat**: ringkasan pembahasan, daftar keputusan, serta checklist tindak lanjut (*action items*).

## Cara Menambah Modul Baru

1. Buat folder baru di `src/modules/<nama-modul>/`.
2. Buat komponen screen yang menerima `ModuleScreenProps` (`initialSubMenuId`, `onNavigateBack`).
3. Ekspor objek `AppModule` di `src/modules/<nama-modul>/index.ts`.
4. Daftarkan modul tersebut di `src/modules/index.ts`. Menu di Dashboard akan muncul otomatis.

## Menjalankan Project

```bash
npm install
npx tsc --noEmit
npm start
```
