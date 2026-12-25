import type { CriterionProgress, PpeppStage, ProdiItem } from './types';

const emptyStages = (): Record<PpeppStage, boolean> => ({
  penetapan: false,
  pelaksanaan: false,
  evaluasi: false,
  pengendalian: false,
  peningkatan: false,
});

export function buildCriteria(
  prefix: string,
  items: Array<{ code: string; title: string; description?: string }>
): CriterionProgress[] {
  return items.map((it) => ({
    id: `${prefix}-${it.code.toLowerCase().replace(/[^a-z0-9]/g, '')}`,
    code: it.code,
    title: it.title,
    ...(it.description ? { description: it.description } : {}),
    stages: emptyStages(),
  }));
}

/**
 * 6 Kriteria Utama LAM INFOKOM (Instrumen terbaru, selaras Permendiktisaintek No. 39/2025)
 */
export const LAM_INFOKOM_TEMPLATE: Array<{
  code: string;
  title: string;
  description?: string;
}> = [
  {
    code: 'C.1',
    title: 'Budaya Mutu',
    description: 'Tata kelola, SPMI, PPEPP, AMI, RTM dan peningkatan mutu',
  },
  {
    code: 'C.2',
    title: 'Relevansi Pendidikan',
    description: 'Kurikulum, dosen, mahasiswa, pembelajaran dan lulusan',
  },
  {
    code: 'C.3',
    title: 'Relevansi Penelitian',
    description: 'Roadmap, produktivitas, publikasi, pendanaan dan luaran penelitian',
  },
  {
    code: 'C.4',
    title: 'Relevansi Pengabdian kepada Masyarakat',
    description: 'Roadmap, pelaksanaan, luaran dan manfaat PkM',
  },
  {
    code: 'C.5',
    title: 'Akuntabilitas',
    description: 'Tata kelola sumber daya, keuangan, sarana prasarana dan transparansi',
  },
  {
    code: 'C.6',
    title: 'Diferensiasi Misi',
    description: 'Kekhasan, keunggulan dan pencapaian visi keilmuan program studi',
  },
];

/**
 * 7 Kriteria LAMEMBA (IAU LAMEMBA 2026, selaras Permendiktisaintek No. 39/2025)
 */
export const LAMEMBA_TEMPLATE: Array<{
  code: string;
  title: string;
  description?: string;
}> = [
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
