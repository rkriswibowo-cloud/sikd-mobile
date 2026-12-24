import React, { createContext, useContext, useEffect, useState } from 'react';
import { doc, onSnapshot, setDoc } from 'firebase/firestore';
import { db, isFirebaseConfigured } from './firebase';

export interface VisiMisiData {
  visi: string;
  misiSingkat: string;
  misiLengkap: string[];
  periodeRenstra: string;
}

export const defaultVisiMisi: VisiMisiData = {
  visi: 'Menjadi Fakultas Unggul, Inovatif, dan Berdaya Saing Global pada Tahun 2030.',
  misiSingkat:
    'Menyelenggarakan pendidikan berkualitas, riset berdampak, serta tata kelola dekanat yang transparan dan akuntabel.',
  misiLengkap: [
    'Menyelenggarakan pendidikan tinggi berbasis kompetensi dan teknologi yang adaptif terhadap perkembangan global.',
    'Mengembangkan penelitian dan publikasi ilmiah bereputasi yang memberi solusi nyata bagi masyarakat.',
    'Mewujudkan tata kelola fakultas yang transparan, akuntabel, dan berbasis kinerja terukur.',
    'Memperluas jejaring kerja sama strategis dengan industri, pemerintah, dan institusi internasional.',
  ],
  periodeRenstra: 'Renstra 2026–2030',
};

interface VisiMisiContextValue {
  visiMisi: VisiMisiData;
  updateVisiMisi: (next: VisiMisiData) => void;
}

const VisiMisiContext = createContext<VisiMisiContextValue | null>(null);

export function VisiMisiProvider({ children }: { children: React.ReactNode }) {
  const [visiMisi, setVisiMisi] = useState<VisiMisiData>(defaultVisiMisi);

  useEffect(() => {
    if (!isFirebaseConfigured || !db) return;
    const ref = doc(db, 'sikd_profile', 'visi_misi');
    const unsub = onSnapshot(ref, (snap) => {
      if (snap.exists()) {
        const data = snap.data() as Partial<VisiMisiData>;
        setVisiMisi({
          visi: data.visi || defaultVisiMisi.visi,
          misiSingkat: data.misiSingkat || defaultVisiMisi.misiSingkat,
          misiLengkap:
            Array.isArray(data.misiLengkap) && data.misiLengkap.length > 0
              ? data.misiLengkap
              : defaultVisiMisi.misiLengkap,
          periodeRenstra:
            data.periodeRenstra || defaultVisiMisi.periodeRenstra,
        });
      }
    });
    return () => unsub();
  }, []);

  const updateVisiMisi = (next: VisiMisiData) => {
    setVisiMisi(next);
    if (isFirebaseConfigured && db) {
      setDoc(doc(db, 'sikd_profile', 'visi_misi'), next).catch(() => {
        // Keep local state if offline
      });
    }
  };

  return (
    <VisiMisiContext.Provider value={{ visiMisi, updateVisiMisi }}>
      {children}
    </VisiMisiContext.Provider>
  );
}

export function useVisiMisi() {
  const ctx = useContext(VisiMisiContext);
  if (!ctx) {
    throw new Error('useVisiMisi harus digunakan di dalam VisiMisiProvider');
  }
  return ctx;
}
