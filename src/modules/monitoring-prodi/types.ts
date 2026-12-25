import type {
  AttachmentSource,
  InvitationAttachment,
} from '../manajemen-rapat/types';

export type { AttachmentSource, InvitationAttachment };

export type LamType = 'LAM INFOKOM' | 'LAMEMBA';

export type PpeppStage =
  | 'penetapan'
  | 'pelaksanaan'
  | 'evaluasi'
  | 'pengendalian'
  | 'peningkatan';

export const PPEPP_STAGES: Array<{
  key: PpeppStage;
  label: string;
  short: string;
}> = [
  { key: 'penetapan', label: 'Penetapan', short: 'P1' },
  { key: 'pelaksanaan', label: 'Pelaksanaan', short: 'P2' },
  { key: 'evaluasi', label: 'Evaluasi', short: 'E' },
  { key: 'pengendalian', label: 'Pengendalian', short: 'P3' },
  { key: 'peningkatan', label: 'Peningkatan', short: 'P4' },
];

export interface CriterionProgress {
  id: string;
  code: string;
  title: string;
  description?: string;
  stages: Record<PpeppStage, boolean>;
  catatan?: string;
  lampiran?: InvitationAttachment;
}

export interface ProdiItem {
  id: string;
  nama: string;
  jenjang: string;
  lam: LamType;
  statusAkreditasi: string;
  nomorSk?: string;
  berlakuHingga?: string;
  targetPeringkat?: string;
  criteria: CriterionProgress[];
  updatedAt: number;
}

export type AmiKategori = 'Mayor' | 'Minor' | 'Observasi';
export type AmiStatus = 'Open' | 'Proses' | 'Selesai';

export interface AmiFinding {
  id: string;
  prodiId: string;
  kategori: AmiKategori;
  deskripsi: string;
  rencanaPerbaikan: string;
  pic: string;
  tenggat: string;
  status: AmiStatus;
  createdAt: number;
  updatedAt: number;
}

export function calcProdiProgress(prodi: ProdiItem): {
  done: number;
  total: number;
  percent: number;
} {
  let done = 0;
  let total = 0;
  for (const c of prodi.criteria) {
    for (const s of PPEPP_STAGES) {
      total += 1;
      if (c.stages[s.key]) done += 1;
    }
  }
  const percent = total > 0 ? Math.round((done / total) * 100) : 0;
  return { done, total, percent };
}
