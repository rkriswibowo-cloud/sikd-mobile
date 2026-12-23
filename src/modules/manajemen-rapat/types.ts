export type MeetingStatus = 'Terjadwal' | 'Berlangsung' | 'Selesai' | 'Dibatalkan';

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

export interface MeetingMinutes {
  id: string;
  meetingId: string;
  notulis: string;
  ringkasan: string;
  keputusan: string[];
  tindakLanjut: ActionItem[];
  updatedAt: string;
}
