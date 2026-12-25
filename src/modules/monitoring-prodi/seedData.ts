import type { CriterionProgress, PpeppStage, ProdiItem } from './types';

const emptyStages = (): Record<PpeppStage, boolean> => ({
  penetapan: false,
  pelaksanaan: false,
  evaluasi: false,
  pengendalian: false,
  peningkatan: false,
});

function buildCriteria(
  prefix: string,
  items: Array<{ code: string; title: string }>
): CriterionProgress[] {
  return items.map((it) => ({
    id: `${prefix}-${it.code.toLowerCase()}`,
    code: it.code,
    title: it.title,
    stages: emptyStages(),
  }));
}

/**
 * 9 Kriteria LAM INFOKOM (Instrumen 2.0 / 2.1, selaras Permendiktisaintek No. 39/2025)
 */
export const LAM_INFOKOM_TEMPLATE: Array<{ code: string; title: string }> = [
  { code: 'K1', title: 'Visi, Misi, Tujuan, dan Strategi (VMTS)' },
  { code: 'K2', title: 'Tata Pamong, Tata Kelola, dan Kerja Sama' },
  { code: 'K3', title: 'Mahasiswa' },
  { code: 'K4', title: 'Sumber Daya Manusia (Dosen & Tendik)' },
  { code: 'K5', title: 'Keuangan, Sarana, dan Prasarana' },
  { code: 'K6', title: 'Pendidikan' },
  { code: 'K7', title: 'Penelitian' },
  { code: 'K8', title: 'Pengabdian kepada Masyarakat (PkM)' },
  { code: 'K9', title: 'Luaran dan Capaian Tridharma' },
];

/**
 * 7 Kriteria LAMEMBA (IAU LAMEMBA 2026, selaras Permendiktisaintek No. 39/2025)
 */
export const LAMEMBA_TEMPLATE: Array<{ code: string; title: string }> = [
  { code: 'K1', title: 'Visi, Misi, Tujuan, dan Strategi (VMTS)' },
  { code: 'K2', title: 'Tata Pamong, Tata Kelola, dan Kerja Sama' },
  { code: 'K3', title: 'Mahasiswa' },
  { code: 'K4', title: 'Sumber Daya Manusia (Dosen & Tendik)' },
  { code: 'K5', title: 'Keuangan, Sarana, dan Prasarana' },
  { code: 'K6', title: 'Pendidikan & Kurikulum (Tridharma)' },
  { code: 'K7', title: 'Penelitian, PkM, serta Luaran & Capaian' },
];

const now = Date.now();

export const initialProdiList: ProdiItem[] = [
  {
    id: 'prodi-bd',
    nama: 'Bisnis Digital',
    jenjang: 'S1',
    lam: 'LAM INFOKOM',
    statusAkreditasi: 'Terakreditasi',
    targetPeringkat: 'Baik Sekali / Unggul',
    criteria: buildCriteria('bd', LAM_INFOKOM_TEMPLATE),
    updatedAt: now,
  },
  {
    id: 'prodi-kwu',
    nama: 'Kewirausahaan',
    jenjang: 'S1',
    lam: 'LAMEMBA',
    statusAkreditasi: 'Terakreditasi Pertama',
    targetPeringkat: 'Baik / Baik Sekali',
    criteria: buildCriteria('kwu', LAMEMBA_TEMPLATE),
    updatedAt: now,
  },
  {
    id: 'prodi-rpl',
    nama: 'Rekayasa Perangkat Lunak',
    jenjang: 'S1',
    lam: 'LAM INFOKOM',
    statusAkreditasi: 'Baik',
    targetPeringkat: 'Baik Sekali / Unggul',
    criteria: buildCriteria('rpl', LAM_INFOKOM_TEMPLATE),
    updatedAt: now,
  },
  {
    id: 'prodi-si',
    nama: 'Sistem Informasi',
    jenjang: 'S1',
    lam: 'LAM INFOKOM',
    statusAkreditasi: 'Baik',
    targetPeringkat: 'Baik Sekali / Unggul',
    criteria: buildCriteria('si', LAM_INFOKOM_TEMPLATE),
    updatedAt: now,
  },
];
