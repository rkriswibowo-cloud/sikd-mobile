export type MeetingStatus = 'Terjadwal' | 'Berlangsung' | 'Selesai' | 'Dibatalkan';

export type AttachmentSource = 'file' | 'drive';

export interface InvitationAttachment {
  source: AttachmentSource;
  label: string;
  uriOrUrl: string;
  mimeType?: string;
}

export interface MeetingInvitation {
  id: string;
  nomorSurat: string;
  judul: string;
  tanggal: string;
  waktu: string;
  lokasi: string;
  pimpinanRapat: string;
  agenda: string;
  status: MeetingStatus;
  jumlahUndangan: number;
  lampiran?: InvitationAttachment;
}

export type AttendanceStatus = 'Hadir' | 'Izin' | 'Tidak Hadir' | 'Belum Konfirmasi';

export interface AttendanceRecord {
  id: string;
  meetingId: string;
  nama: string;
  jabatan: string;
  status: AttendanceStatus;
  waktuCheckIn?: string;
}

export interface MeetingPhoto {
  id: string;
  meetingId: string;
  uri: string;
  caption: string;
  uploadedAt: string;
  uploadedBy: string;
}

export interface ActionItem {
  id: string;
  tugas: string;
  penanggungJawab: string;
  tenggat: string;
  selesai: boolean;
}

export interface NotulensiRow {
  id: string;
  agenda: string;
  pembahasan: string;
  rencanaTindakLanjut: string;
  pic: string;
  selesai?: boolean;
}

export interface MeetingMinutes {
  id: string;
  meetingId: string;
  notulis: string;
  ringkasan: string;
  keputusan: string[];
  tindakLanjut: ActionItem[];
  tabelNotulensi?: NotulensiRow[];
  updatedAt: string;
}
