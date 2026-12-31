import React, { createContext, useContext, useEffect, useState } from 'react';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  onSnapshot,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import { db, isFirebaseConfigured } from '../../core/firebase';
import type {
  ActionItem,
  AttendanceRecord,
  AttendanceStatus,
  InvitationAttachment,
  MeetingInvitation,
  MeetingMinutes,
  MeetingPhoto,
  MeetingStatus,
  NotulensiRow,
} from './types';

const COLLECTIONS = {
  invitations: 'manajemen_rapat_invitations',
  attendance: 'manajemen_rapat_attendance',
  photos: 'manajemen_rapat_photos',
  minutes: 'manajemen_rapat_minutes',
  meta: 'manajemen_rapat_meta',
} as const;

function stripUndefined<T extends Record<string, unknown>>(obj: T): T {
  const result: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(obj)) {
    if (v !== undefined) {
      result[k] = v;
    }
  }
  return result as T;
}

interface ManajemenRapatContextValue {
  invitations: MeetingInvitation[];
  attendance: AttendanceRecord[];
  photos: MeetingPhoto[];
  minutes: MeetingMinutes[];
  isFirestoreActive: boolean;
  isLoading: boolean;
  syncError: string | null;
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
  addActionItem: (
    minutesId: string,
    item: Omit<ActionItem, 'id' | 'selesai'>
  ) => void;
  updateActionItem: (
    minutesId: string,
    actionId: string,
    patch: Partial<Omit<ActionItem, 'id'>>
  ) => void;
  deleteActionItem: (minutesId: string, actionId: string) => void;
  saveMinutesSummary: (
    meetingId: string,
    notulis: string,
    ringkasan: string,
    keputusanBaru?: string
  ) => void;
  addNotulensiRow: (meetingId: string, row: Omit<NotulensiRow, 'id'>) => void;
  updateNotulensiRow: (
    minutesId: string,
    rowId: string,
    patch: Partial<Omit<NotulensiRow, 'id'>>
  ) => void;
  deleteNotulensiRow: (minutesId: string, rowId: string) => void;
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
    agenda:
      'Evaluasi capaian IKU 2026, serapan anggaran, dan persiapan akreditasi prodi.',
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
    tabelNotulensi: [
      {
        id: 'row-1',
        agenda: 'Review RPS Berbasis OBE',
        pembahasan: 'Penyelarasan CPL dan CPMK seluruh prodi untuk semester genap.',
        rencanaTindakLanjut: 'Finalisasi & unggah RPS terbaru sebelum 10 Jan 2027.',
        pic: 'Tim Penjaminan Mutu & Kaprodi',
        selesai: true,
      },
      {
        id: 'row-2',
        agenda: 'Konversi SKS Program MBKM',
        pembahasan: 'Standarisasi konversi 20 SKS untuk magang industri & riset.',
        rencanaTindakLanjut: 'Sosialisasi pedoman konversi ke seluruh Kaprodi.',
        pic: 'Dr. Siti Rahmawati (WD I)',
        selesai: false,
      },
    ],
    updatedAt: '18 Des 2026, 16:00',
  },
];

const MONTH_MAP_ID: Record<string, number> = {
  jan: 0,
  feb: 1,
  mar: 2,
  apr: 3,
  mei: 4,
  may: 4,
  jun: 5,
  jul: 6,
  agu: 7,
  agt: 7,
  aug: 7,
  sep: 8,
  okt: 9,
  oct: 9,
  nov: 10,
  des: 11,
  dec: 11,
};

function parseMeetingSortTimestamp(tanggal: string): number {
  const s = (tanggal || '').trim();
  // Format: "07 Mar 2026" or "07 Maret 2026"
  const idMatch = s.match(/^(\d{1,2})\s+([A-Za-z]+)\s+(\d{4})$/);
  if (idMatch) {
    const day = parseInt(idMatch[1], 10);
    const monthKey = idMatch[2].toLowerCase().slice(0, 3);
    const year = parseInt(idMatch[3], 10);
    const monthIdx = MONTH_MAP_ID[monthKey];
    if (monthIdx !== undefined && day >= 1 && day <= 31) {
      return new Date(year, monthIdx, day).getTime();
    }
  }
  // Format: "2026-03-07"
  const isoMatch = s.match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})$/);
  if (isoMatch) {
    const year = parseInt(isoMatch[1], 10);
    const monthIdx = parseInt(isoMatch[2], 10) - 1;
    const day = parseInt(isoMatch[3], 10);
    return new Date(year, monthIdx, day).getTime();
  }
  // Format: "07/03/2026" or "07-03-2026"
  const dmyMatch = s.match(/^(\d{1,2})[-/](\d{1,2})[-/](\d{4})$/);
  if (dmyMatch) {
    const day = parseInt(dmyMatch[1], 10);
    const monthIdx = parseInt(dmyMatch[2], 10) - 1;
    const year = parseInt(dmyMatch[3], 10);
    return new Date(year, monthIdx, day).getTime();
  }
  const fallback = Date.parse(s);
  return Number.isNaN(fallback) ? Number.MAX_SAFE_INTEGER : fallback;
}

function sortInvitationsByDate(
  items: MeetingInvitation[]
): MeetingInvitation[] {
  return [...items].sort((a, b) => {
    const diff =
      parseMeetingSortTimestamp(a.tanggal) -
      parseMeetingSortTimestamp(b.tanggal);
    if (diff !== 0) return diff;
    return (a.waktu || '').localeCompare(b.waktu || '');
  });
}

const ManajemenRapatContext = createContext<ManajemenRapatContextValue | null>(
  null
);

export function ManajemenRapatProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const [invitations, setInvitations] = useState<MeetingInvitation[]>(
    isFirebaseConfigured ? [] : sortInvitationsByDate(initialInvitations)
  );
  const [attendance, setAttendance] = useState<AttendanceRecord[]>(
    isFirebaseConfigured ? [] : initialAttendance
  );
  const [photos, setPhotos] = useState<MeetingPhoto[]>(
    isFirebaseConfigured ? [] : initialPhotos
  );
  const [minutes, setMinutes] = useState<MeetingMinutes[]>(
    isFirebaseConfigured ? [] : initialMinutes
  );
  const [isLoading, setIsLoading] = useState<boolean>(isFirebaseConfigured);
  const [syncError, setSyncError] = useState<string | null>(null);

  useEffect(() => {
    if (!isFirebaseConfigured || !db) return;

    const firestore = db;
    let cancelled = false;

    const ensureInitialSeedOnce = async () => {
      try {
        const seedRef = doc(firestore, COLLECTIONS.meta, 'seed_v1');
        const seedSnap = await getDoc(seedRef);
        if (!seedSnap.exists()) {
          await Promise.all([
            ...initialInvitations.map((item) => {
              const { id, ...data } = item;
              return setDoc(
                doc(firestore, COLLECTIONS.invitations, id),
                stripUndefined(data as Record<string, unknown>)
              );
            }),
            ...initialAttendance.map((item) => {
              const { id, ...data } = item;
              return setDoc(
                doc(firestore, COLLECTIONS.attendance, id),
                stripUndefined(data as Record<string, unknown>)
              );
            }),
            ...initialPhotos.map((item) => {
              const { id, ...data } = item;
              return setDoc(
                doc(firestore, COLLECTIONS.photos, id),
                stripUndefined(data as Record<string, unknown>)
              );
            }),
            ...initialMinutes.map((item) => {
              const { id, ...data } = item;
              return setDoc(
                doc(firestore, COLLECTIONS.minutes, id),
                stripUndefined(data as Record<string, unknown>)
              );
            }),
            setDoc(seedRef, { seeded: true, seededAt: new Date().toISOString() }),
          ]);
        }
      } catch (err) {
        if (!cancelled) {
          setSyncError(
            err instanceof Error ? err.message : 'Gagal sinkronisasi awal'
          );
        }
      }
    };

    ensureInitialSeedOnce();

    const unsubInv = onSnapshot(
      collection(firestore, COLLECTIONS.invitations),
      (snap) => {
        const rows = snap.docs.map((d) => ({
          ...(d.data() as Omit<MeetingInvitation, 'id'>),
          id: d.id,
        }));
        setInvitations(sortInvitationsByDate(rows));
        setIsLoading(false);
        setSyncError(null);
      },
      (err) => {
        setSyncError(err.message);
        setIsLoading(false);
      }
    );

    const unsubAtt = onSnapshot(
      collection(firestore, COLLECTIONS.attendance),
      (snap) => {
        const rows = snap.docs.map((d) => ({
          ...(d.data() as Omit<AttendanceRecord, 'id'>),
          id: d.id,
        }));
        setAttendance(rows);
      },
      (err) => setSyncError(err.message)
    );

    const unsubPhotos = onSnapshot(
      collection(firestore, COLLECTIONS.photos),
      (snap) => {
        const rows = snap.docs.map((d) => ({
          ...(d.data() as Omit<MeetingPhoto, 'id'>),
          id: d.id,
        }));
        setPhotos(rows);
      },
      (err) => setSyncError(err.message)
    );

    const unsubMinutes = onSnapshot(
      collection(firestore, COLLECTIONS.minutes),
      (snap) => {
        const rows = snap.docs.map((d) => ({
          ...(d.data() as Omit<MeetingMinutes, 'id'>),
          id: d.id,
        }));
        setMinutes(rows);
      },
      (err) => setSyncError(err.message)
    );

    return () => {
      cancelled = true;
      unsubInv();
      unsubAtt();
      unsubPhotos();
      unsubMinutes();
    };
  }, []);

  const addInvitation = (input: Omit<MeetingInvitation, 'id'>) => {
    const id = `rapat-${Date.now()}`;
    const newItem: MeetingInvitation = { ...input, id };
    setInvitations((prev) => sortInvitationsByDate([newItem, ...prev]));

    if (isFirebaseConfigured && db) {
      setDoc(
        doc(db, COLLECTIONS.invitations, id),
        stripUndefined(input as Record<string, unknown>)
      ).catch((err) => setSyncError(err.message));
    }
  };

  const updateInvitation = (
    id: string,
    patch: Partial<Omit<MeetingInvitation, 'id'>>
  ) => {
    setInvitations((prev) =>
      sortInvitationsByDate(
        prev.map((item) => (item.id === id ? { ...item, ...patch } : item))
      )
    );

    if (isFirebaseConfigured && db) {
      updateDoc(
        doc(db, COLLECTIONS.invitations, id),
        stripUndefined(patch as Record<string, unknown>)
      ).catch((err) => setSyncError(err.message));
    }
  };

  const deleteInvitation = (id: string) => {
    setInvitations((prev) => prev.filter((item) => item.id !== id));
    setAttendance((prev) => prev.filter((rec) => rec.meetingId !== id));
    setPhotos((prev) => prev.filter((p) => p.meetingId !== id));
    setMinutes((prev) => prev.filter((m) => m.meetingId !== id));

    if (isFirebaseConfigured && db) {
      deleteDoc(doc(db, COLLECTIONS.invitations, id)).catch((err) =>
        setSyncError(err.message)
      );
    }
  };

  const updateInvitationStatus = (id: string, status: MeetingStatus) => {
    updateInvitation(id, { status });
  };

  const updateInvitationAttachment = (
    id: string,
    lampiran: InvitationAttachment | undefined
  ) => {
    setInvitations((prev) =>
      prev.map((item) => (item.id === id ? { ...item, lampiran } : item))
    );
    if (isFirebaseConfigured && db) {
      updateDoc(doc(db, COLLECTIONS.invitations, id), {
        lampiran: lampiran ?? null,
      }).catch((err) => setSyncError(err.message));
    }
  };

  const updateAttendanceStatus = (
    recordId: string,
    status: AttendanceStatus
  ) => {
    const now = new Date();
    const timeLabel = `${String(now.getHours()).padStart(2, '0')}:${String(
      now.getMinutes()
    ).padStart(2, '0')} WIB`;
    const waktuCheckIn = status === 'Hadir' ? timeLabel : undefined;

    setAttendance((prev) =>
      prev.map((rec) =>
        rec.id === recordId ? { ...rec, status, waktuCheckIn } : rec
      )
    );

    if (isFirebaseConfigured && db) {
      updateDoc(doc(db, COLLECTIONS.attendance, recordId), {
        status,
        waktuCheckIn: waktuCheckIn ?? null,
      }).catch((err) => setSyncError(err.message));
    }
  };

  const addParticipant = (meetingId: string, nama: string, jabatan: string) => {
    const id = `att-${Date.now()}`;
    const payload: Omit<AttendanceRecord, 'id'> = {
      meetingId,
      nama,
      jabatan,
      status: 'Belum Konfirmasi',
    };
    setAttendance((prev) => [{ ...payload, id }, ...prev]);

    if (isFirebaseConfigured && db) {
      setDoc(doc(db, COLLECTIONS.attendance, id), payload).catch((err) =>
        setSyncError(err.message)
      );
    }
  };

  const deleteParticipant = (recordId: string) => {
    setAttendance((prev) => prev.filter((rec) => rec.id !== recordId));
    if (isFirebaseConfigured && db) {
      deleteDoc(doc(db, COLLECTIONS.attendance, recordId)).catch((err) =>
        setSyncError(err.message)
      );
    }
  };

  const addPhoto = (meetingId: string, uri: string, caption: string) => {
    const id = `foto-${Date.now()}`;
    const payload: Omit<MeetingPhoto, 'id'> = {
      meetingId,
      uri,
      caption,
      uploadedAt: 'Baru saja',
      uploadedBy: 'Admin Dekanat',
    };
    setPhotos((prev) => [{ ...payload, id }, ...prev]);

    if (isFirebaseConfigured && db) {
      setDoc(doc(db, COLLECTIONS.photos, id), payload).catch((err) =>
        setSyncError(err.message)
      );
    }
  };

  const deletePhoto = (photoId: string) => {
    setPhotos((prev) => prev.filter((p) => p.id !== photoId));
    if (isFirebaseConfigured && db) {
      deleteDoc(doc(db, COLLECTIONS.photos, photoId)).catch((err) =>
        setSyncError(err.message)
      );
    }
  };

  const toggleActionItem = (minutesId: string, actionId: string) => {
    let updatedActions: MeetingMinutes['tindakLanjut'] | null = null;

    setMinutes((prev) =>
      prev.map((m) => {
        if (m.id !== minutesId) return m;
        updatedActions = m.tindakLanjut.map((act) =>
          act.id === actionId ? { ...act, selesai: !act.selesai } : act
        );
        return { ...m, tindakLanjut: updatedActions };
      })
    );

    if (isFirebaseConfigured && db && updatedActions) {
      updateDoc(doc(db, COLLECTIONS.minutes, minutesId), {
        tindakLanjut: updatedActions,
      }).catch((err) => setSyncError(err.message));
    }
  };

  const addActionItem = (
    minutesId: string,
    item: Omit<ActionItem, 'id' | 'selesai'>
  ) => {
    const newAction: ActionItem = {
      ...item,
      id: `act-${Date.now()}`,
      selesai: false,
    };
    let updatedActions: MeetingMinutes['tindakLanjut'] | null = null;

    setMinutes((prev) =>
      prev.map((m) => {
        if (m.id !== minutesId) return m;
        updatedActions = [...m.tindakLanjut, newAction];
        return { ...m, tindakLanjut: updatedActions, updatedAt: 'Baru saja' };
      })
    );

    if (isFirebaseConfigured && db && updatedActions) {
      updateDoc(doc(db, COLLECTIONS.minutes, minutesId), {
        tindakLanjut: updatedActions,
        updatedAt: 'Baru saja',
      }).catch((err) => setSyncError(err.message));
    }
  };

  const updateActionItem = (
    minutesId: string,
    actionId: string,
    patch: Partial<Omit<ActionItem, 'id'>>
  ) => {
    let updatedActions: MeetingMinutes['tindakLanjut'] | null = null;

    setMinutes((prev) =>
      prev.map((m) => {
        if (m.id !== minutesId) return m;
        updatedActions = m.tindakLanjut.map((act) =>
          act.id === actionId ? { ...act, ...patch } : act
        );
        return { ...m, tindakLanjut: updatedActions, updatedAt: 'Baru saja' };
      })
    );

    if (isFirebaseConfigured && db && updatedActions) {
      updateDoc(doc(db, COLLECTIONS.minutes, minutesId), {
        tindakLanjut: updatedActions,
        updatedAt: 'Baru saja',
      }).catch((err) => setSyncError(err.message));
    }
  };

  const deleteActionItem = (minutesId: string, actionId: string) => {
    let updatedActions: MeetingMinutes['tindakLanjut'] | null = null;

    setMinutes((prev) =>
      prev.map((m) => {
        if (m.id !== minutesId) return m;
        updatedActions = m.tindakLanjut.filter((act) => act.id !== actionId);
        return { ...m, tindakLanjut: updatedActions, updatedAt: 'Baru saja' };
      })
    );

    if (isFirebaseConfigured && db && updatedActions) {
      updateDoc(doc(db, COLLECTIONS.minutes, minutesId), {
        tindakLanjut: updatedActions,
        updatedAt: 'Baru saja',
      }).catch((err) => setSyncError(err.message));
    }
  };

  const saveMinutesSummary = (
    meetingId: string,
    notulis: string,
    ringkasan: string,
    keputusanBaru?: string
  ) => {
    const existing = minutes.find((m) => m.meetingId === meetingId);
    if (existing) {
      const nextKeputusan = keputusanBaru
        ? [...existing.keputusan, keputusanBaru]
        : existing.keputusan;
      const patch = {
        notulis,
        ringkasan,
        keputusan: nextKeputusan,
        updatedAt: 'Baru saja',
      };
      setMinutes((prev) =>
        prev.map((m) => (m.meetingId === meetingId ? { ...m, ...patch } : m))
      );

      if (isFirebaseConfigured && db) {
        updateDoc(doc(db, COLLECTIONS.minutes, existing.id), patch).catch(
          (err) => setSyncError(err.message)
        );
      }
      return;
    }

    const id = `not-${Date.now()}`;
    const payload: Omit<MeetingMinutes, 'id'> = {
      meetingId,
      notulis,
      ringkasan,
      keputusan: keputusanBaru ? [keputusanBaru] : [],
      tindakLanjut: [],
      updatedAt: 'Baru saja',
    };
    setMinutes((prev) => [{ ...payload, id }, ...prev]);

    if (isFirebaseConfigured && db) {
      setDoc(doc(db, COLLECTIONS.minutes, id), payload).catch((err) =>
        setSyncError(err.message)
      );
    }
  };

  const addNotulensiRow = (
    meetingId: string,
    row: Omit<NotulensiRow, 'id'>
  ) => {
    const newRow: NotulensiRow = { ...row, id: `row-${Date.now()}` };
    const existing = minutes.find((m) => m.meetingId === meetingId);
    if (existing) {
      const nextRows = [...(existing.tabelNotulensi ?? []), newRow];
      setMinutes((prev) =>
        prev.map((m) =>
          m.meetingId === meetingId
            ? { ...m, tabelNotulensi: nextRows, updatedAt: 'Baru saja' }
            : m
        )
      );
      if (isFirebaseConfigured && db) {
        updateDoc(doc(db, COLLECTIONS.minutes, existing.id), {
          tabelNotulensi: nextRows,
          updatedAt: 'Baru saja',
        }).catch((err) => setSyncError(err.message));
      }
      return;
    }

    const id = `not-${Date.now()}`;
    const payload: Omit<MeetingMinutes, 'id'> = {
      meetingId,
      notulis: 'Sekretariat Dekanat',
      ringkasan: row.pembahasan || row.agenda,
      keputusan: [],
      tindakLanjut: [],
      tabelNotulensi: [newRow],
      updatedAt: 'Baru saja',
    };
    setMinutes((prev) => [{ ...payload, id }, ...prev]);
    if (isFirebaseConfigured && db) {
      setDoc(doc(db, COLLECTIONS.minutes, id), payload).catch((err) =>
        setSyncError(err.message)
      );
    }
  };

  const updateNotulensiRow = (
    minutesId: string,
    rowId: string,
    patch: Partial<Omit<NotulensiRow, 'id'>>
  ) => {
    let nextRows: NotulensiRow[] | null = null;
    setMinutes((prev) =>
      prev.map((m) => {
        if (m.id !== minutesId) return m;
        nextRows = (m.tabelNotulensi ?? []).map((r) =>
          r.id === rowId ? { ...r, ...patch } : r
        );
        return { ...m, tabelNotulensi: nextRows, updatedAt: 'Baru saja' };
      })
    );
    if (isFirebaseConfigured && db && nextRows) {
      updateDoc(doc(db, COLLECTIONS.minutes, minutesId), {
        tabelNotulensi: nextRows,
        updatedAt: 'Baru saja',
      }).catch((err) => setSyncError(err.message));
    }
  };

  const deleteNotulensiRow = (minutesId: string, rowId: string) => {
    let nextRows: NotulensiRow[] | null = null;
    setMinutes((prev) =>
      prev.map((m) => {
        if (m.id !== minutesId) return m;
        nextRows = (m.tabelNotulensi ?? []).filter((r) => r.id !== rowId);
        return { ...m, tabelNotulensi: nextRows, updatedAt: 'Baru saja' };
      })
    );
    if (isFirebaseConfigured && db && nextRows) {
      updateDoc(doc(db, COLLECTIONS.minutes, minutesId), {
        tabelNotulensi: nextRows,
        updatedAt: 'Baru saja',
      }).catch((err) => setSyncError(err.message));
    }
  };

  return (
    <ManajemenRapatContext.Provider
      value={{
        invitations,
        attendance,
        photos,
        minutes,
        isFirestoreActive: isFirebaseConfigured,
        isLoading,
        syncError,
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
        addActionItem,
        updateActionItem,
        deleteActionItem,
        saveMinutesSummary,
        addNotulensiRow,
        updateNotulensiRow,
        deleteNotulensiRow,
      }}
    >
      {children}
    </ManajemenRapatContext.Provider>
  );
}

export function useManajemenRapat() {
  const ctx = useContext(ManajemenRapatContext);
  if (!ctx) {
    throw new Error(
      'useManajemenRapat harus digunakan di dalam ManajemenRapatProvider'
    );
  }
  return ctx;
}
