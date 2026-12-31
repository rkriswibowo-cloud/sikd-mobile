export type ProgramKerjaStatus = 'Selesai' | 'Berjalan' | 'Tidak Selesai';

export type JenisAnggaran = 'OPEX' | 'CAPEX';

export interface ProgramKerjaItem {
  id: string;
  nomorUrut?: number;
  unit: string;
  namaProgram: string;
  jenisAnggaran: JenisAnggaran;
  bulan: string;
  anggaran: number;
  realisasiAnggaran?: number;
  keterangan: string;
  status: ProgramKerjaStatus;
  createdAt?: number;
  updatedAt?: number;
}

export const BULAN_OPTIONS = [
  'September',
  'Oktober',
  'November',
  'Desember',
  'Januari',
  'Februari',
  'Maret',
  'April',
  'Mei',
  'Juni',
  'Juli',
  'Agustus',
] as const;

export const STATUS_OPTIONS: ProgramKerjaStatus[] = [
  'Berjalan',
  'Selesai',
  'Tidak Selesai',
];

export function formatRupiah(amount: number): string {
  if (!amount || amount <= 0) return '-';
  return `Rp ${amount.toLocaleString('id-ID')}`;
}

export function getRealisasiItem(item: ProgramKerjaItem): number {
  if (typeof item.realisasiAnggaran === 'number') {
    return Math.max(0, item.realisasiAnggaran);
  }
  return item.status === 'Selesai' ? Math.max(0, item.anggaran || 0) : 0;
}
