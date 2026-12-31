export interface JabatanItem {
  id: string;
  nama: string;
  urutan?: number;
}

export interface DosenItem {
  id: string;
  nama: string;
  nidn?: string;
  jabatan: string;
  prodi?: string;
  updatedAt?: string;
}
