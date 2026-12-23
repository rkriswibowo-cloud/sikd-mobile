import React, { createContext, useContext, useState } from 'react';
import type {
  AttendanceRecord,
  AttendanceStatus,
  InvitationAttachment,
  MeetingInvitation,
  MeetingMinutes,
  MeetingPhoto,
  MeetingStatus,
} from './types';

interface ManajemenRapatContextValue {
  invitations: MeetingInvitation[];
  attendance: AttendanceRecord[];
  photos: MeetingPhoto[];
  minutes: MeetingMinutes[];
  addInvitation: (input: Omit<MeetingInvitation, 'id'>) => void;
  updateInvitation: (
    id: string,
    patch: Partial<Omit<MeetingInvitation, 'id'>>
  ) => void;
  deleteInvitation: (id: string) => void;
  updateInvitationStatus: (id: string, status: MeetingStatus) => void;
  updateInvitationAttachment: (
    id: string,
    lampiran: InvitationAttachment | undefined
  ) => void;
  updateAttendanceStatus: (recordId: string, status: AttendanceStatus) => void;
  addParticipant: (meetingId: string, nama: string, jabatan: string) => void;
  deleteParticipant: (recordId: string) => void;
  addPhoto: (meetingId: string, uri: string, caption: string) => void;
  deletePhoto: (photoId: string) => void;
  toggleActionItem: (minutesId: string, actionId: string) => void;
  saveMinutesSummary: (meetingId: string, notulis: string, ringkasan: string, keputusanBaru?: string) => void;
}

const initialInvitations: MeetingInvitation[] = [
  {
    id: 'rapat-1',
    nomorSurat: '042/UN.FK/UND/XII/2026',
    judul: 'Rapat Koordinasi Kinerja Dekanat Triwulan IV',
    tanggal: '24 Des 2026',
    waktu: '09:00 - 11:30 WIB',
    lokasi: 'Ruang Sidang Utama Lt. 2',
    pimpinanRapat: 'Prof. Dr. Ahmad Fauzi, M.Si. (Dekan)',
    agenda: 'Evaluasi capaian IKU 2026, serapan anggaran, dan persiapan akreditasi prodi.',
    status: 'Terjadwal',
    jumlahUndangan: 12,
    lampiran: {
      source: 'drive',
      label: 'Surat_Undangan_Rakor_TW4.pdf (Google Drive)',
      uriOrUrl: 'https://drive.google.com/file/d/contoh-undangan-rakor-tw4/view',
    },
  },
  {
    id: 'rapat-2',
    nomorSurat: '039/UN.FK/UND/XII/2026',
    judul: 'Rapat Evaluasi Kurikulum & MBKM Fakultas',
    tanggal: '18 Des 2026',
    waktu: '13:30 - 15:30 WIB',
    lokasi: 'Ruang Rapat Dekanat Lt. 1',
    pimpinanRapat: 'Dr. Siti Rahmawati, M.Pd. (Wakil Dekan I)',
    agenda: 'Review RPS semester genap dan konversi SKS program magang industri.',
    status: 'Selesai',
    jumlahUndangan: 18,
    lampiran: {
      source: 'file',
      label: 'Undangan_Evaluasi_Kurikulum_MBKM.pdf',
      uriOrUrl: 'file:///dokumen/Undangan_Evaluasi_Kurikulum_MBKM.pdf',
      mimeType: 'application/pdf',
    },
  },
  {
    id: 'rapat-3',
    nomorSurat: '035/UN.FK/UND/XII/2026',
    judul: 'Rapat Percepatan Publikasi & Riset Dosen',
    tanggal: '12 Des 2026',
    waktu: '10:00 - 12:00 WIB',
    lokasi: 'Zoom Meeting / Hybrid',
    pimpinanRapat: 'Dr. Budi Santoso, M.T. (Wakil Dekan III)',
    agenda: 'Monitoring hibah penelitian internal dan insentif jurnal bereputasi.',
    status: 'Selesai',
    jumlahUndangan: 24,
  },
];

const initialAttendance: AttendanceRecord[] = [
  {
    id: 'att-1',
    meetingId: 'rapat-1',
    nama: 'Prof. Dr. Ahmad Fauzi, M.Si.',
    jabatan: 'Dekan',
    status: 'Hadir',
    waktuCheckIn: '08:50 WIB',
  },
  {
    id: 'att-2',
    meetingId: 'rapat-1',
    nama: 'Dr. Siti Rahmawati, M.Pd.',
    jabatan: 'Wakil Dekan I (Akademik)',
    status: 'Hadir',
    waktuCheckIn: '08:55 WIB',
  },
  {
    id: 'att-3',
    meetingId: 'rapat-1',
    nama: 'Drs. Hendra Wijaya, M.M.',
    jabatan: 'Wakil Dekan II (Keuangan & SDM)',
    status: 'Izin',
  },
  {
    id: 'att-4',
    meetingId: 'rapat-1',
    nama: 'Dr. Budi Santoso, M.T.',
    jabatan: 'Wakil Dekan III (Kemahasiswaan)',
    status: 'Belum Konfirmasi',
  },
  {
    id: 'att-5',
    meetingId: 'rapat-2',
    nama: 'Dr. Siti Rahmawati, M.Pd.',
    jabatan: 'Wakil Dekan I (Akademik)',
    status: 'Hadir',
    waktuCheckIn: '13:25 WIB',
  },
  {
    id: 'att-6',
    meetingId: 'rapat-2',
    nama: 'Rina Kusuma, S.Kom., M.Cs.',
    jabatan: 'Kaprodi Teknik Informatika',
    status: 'Hadir',
    waktuCheckIn: '13:28 WIB',
  },
];

const initialPhotos: MeetingPhoto[] = [
  {
    id: 'foto-1',
    meetingId: 'rapat-2',
    uri: 'https://images.unsplash.com/photo-1517245386807-bb43f82c33c4?auto=format&fit=crop&w=800&q=80',
    caption: 'Sesi pemaparan evaluasi kurikulum oleh Wakil Dekan I',
    uploadedAt: '18 Des 2026, 15:40',
    uploadedBy: 'Sekretariat Dekanat',
  },
  {
    id: 'foto-2',
    meetingId: 'rapat-3',
    uri: 'https://images.unsplash.com/photo-1552664730-d307ca884978?auto=format&fit=crop&w=800&q=80',
    caption: 'Diskusi tim riset dan percepatan publikasi fakultas',
    uploadedAt: '12 Des 2026, 12:10',
    uploadedBy: 'Staf Akademik',
  },
];

const initialMinutes: MeetingMinutes[] = [
  {
    id: 'not-1',
    meetingId: 'rapat-2',
    notulis: 'Dewi Lestari, S.E. (Kasubbag Akademik)',
    ringkasan:
      'Rapat membahas penyelarasan RPS berbasis OBE serta standarisasi konversi 20 SKS untuk mahasiswa peserta program MBKM mandiri dan flagship.',
    keputusan: [
      'Seluruh prodi wajib mengunggah RPS terbaru paling lambat 10 Januari 2027.',
      'Dibentuk tim verifikasi konversi SKS MBKM di tingkat fakultas.',
    ],
    tindakLanjut: [
      {
        id: 'act-1',
        tugas: 'Finalisasi template RPS OBE Fakultas',
        penanggungJawab: 'Tim Penjaminan Mutu',
        tenggat: '30 Des 2026',
        selesai: true,
      },
      {
        id: 'act-2',
        tugas: 'Sosialisasi pedoman konversi MBKM ke seluruh Kaprodi',
        penanggungJawab: 'Wakil Dekan I',
        tenggat: '05 Jan 2027',
        selesai: false,
      },
    ],
    updatedAt: '18 Des 2026, 16:00',
  },
];

const ManajemenRapatContext = createContext<ManajemenRapatContextValue | null>(null);

export function ManajemenRapatProvider({ children }: { children: React.ReactNode }) {
  const [invitations, setInvitations] = useState<MeetingInvitation[]>(initialInvitations);
  const [attendance, setAttendance] = useState<AttendanceRecord[]>(initialAttendance);
  const [photos, setPhotos] = useState<MeetingPhoto[]>(initialPhotos);
  const [minutes, setMinutes] = useState<MeetingMinutes[]>(initialMinutes);

  const addInvitation = (input: Omit<MeetingInvitation, 'id'>) => {
    const newItem: MeetingInvitation = {
      ...input,
      id: `rapat-${Date.now()}`,
    };
    setInvitations((prev) => [newItem, ...prev]);
  };

  const updateInvitation = (
    id: string,
    patch: Partial<Omit<MeetingInvitation, 'id'>>
  ) => {
    setInvitations((prev) =>
      prev.map((item) => (item.id === id ? { ...item, ...patch } : item))
    );
  };

  const deleteInvitation = (id: string) => {
    setInvitations((prev) => prev.filter((item) => item.id !== id));
    setAttendance((prev) => prev.filter((rec) => rec.meetingId !== id));
    setPhotos((prev) => prev.filter((p) => p.meetingId !== id));
    setMinutes((prev) => prev.filter((m) => m.meetingId !== id));
  };

  const updateInvitationStatus = (id: string, status: MeetingStatus) => {
    setInvitations((prev) =>
      prev.map((item) => (item.id === id ? { ...item, status } : item))
    );
  };

  const updateInvitationAttachment = (
    id: string,
    lampiran: InvitationAttachment | undefined
  ) => {
    setInvitations((prev) =>
      prev.map((item) => (item.id === id ? { ...item, lampiran } : item))
    );
  };

  const updateAttendanceStatus = (recordId: string, status: AttendanceStatus) => {
    const now = new Date();
    const timeLabel = `${String(now.getHours()).padStart(2, '0')}:${String(
      now.getMinutes()
    ).padStart(2, '0')} WIB`;

    setAttendance((prev) =>
      prev.map((rec) =>
        rec.id === recordId
          ? {
              ...rec,
              status,
              waktuCheckIn: status === 'Hadir' ? timeLabel : undefined,
            }
          : rec
      )
    );
  };

  const addParticipant = (meetingId: string, nama: string, jabatan: string) => {
    const newRec: AttendanceRecord = {
      id: `att-${Date.now()}`,
      meetingId,
      nama,
      jabatan,
      status: 'Belum Konfirmasi',
    };
    setAttendance((prev) => [newRec, ...prev]);
  };

  const deleteParticipant = (recordId: string) => {
    setAttendance((prev) => prev.filter((rec) => rec.id !== recordId));
  };

  const addPhoto = (meetingId: string, uri: string, caption: string) => {
    const newPhoto: MeetingPhoto = {
      id: `foto-${Date.now()}`,
      meetingId,
      uri,
      caption,
      uploadedAt: 'Baru saja',
      uploadedBy: 'Admin Dekanat',
    };
    setPhotos((prev) => [newPhoto, ...prev]);
  };

  const deletePhoto = (photoId: string) => {
    setPhotos((prev) => prev.filter((p) => p.id !== photoId));
  };

  const toggleActionItem = (minutesId: string, actionId: string) => {
    setMinutes((prev) =>
      prev.map((m) =>
        m.id === minutesId
          ? {
              ...m,
              tindakLanjut: m.tindakLanjut.map((act) =>
                act.id === actionId ? { ...act, selesai: !act.selesai } : act
              ),
            }
          : m
      )
    );
  };

  const saveMinutesSummary = (
    meetingId: string,
    notulis: string,
    ringkasan: string,
    keputusanBaru?: string
  ) => {
    setMinutes((prev) => {
      const existing = prev.find((m) => m.meetingId === meetingId);
      if (existing) {
        return prev.map((m) =>
          m.meetingId === meetingId
            ? {
                ...m,
                notulis,
                ringkasan,
                keputusan: keputusanBaru
                  ? [...m.keputusan, keputusanBaru]
                  : m.keputusan,
                updatedAt: 'Baru saja',
              }
            : m
        );
      }

      const created: MeetingMinutes = {
        id: `not-${Date.now()}`,
        meetingId,
        notulis,
        ringkasan,
        keputusan: keputusanBaru ? [keputusanBaru] : [],
        tindakLanjut: [],
        updatedAt: 'Baru saja',
      };
      return [created, ...prev];
    });
  };

  return (
    <ManajemenRapatContext.Provider
      value={{
        invitations,
        attendance,
        photos,
        minutes,
        addInvitation,
        updateInvitation,
        deleteInvitation,
        updateInvitationStatus,
        updateInvitationAttachment,
        updateAttendanceStatus,
        addParticipant,
        deleteParticipant,
        addPhoto,
        deletePhoto,
        toggleActionItem,
        saveMinutesSummary,
      }}
    >
      {children}
    </ManajemenRapatContext.Provider>
  );
}

export function useManajemenRapat() {
  const ctx = useContext(ManajemenRapatContext);
  if (!ctx) {
    throw new Error('useManajemenRapat harus digunakan di dalam ManajemenRapatProvider');
  }
  return ctx;
}
