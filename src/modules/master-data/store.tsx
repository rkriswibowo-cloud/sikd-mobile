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
import type { DosenItem, JabatanItem } from './types';

const COLLECTIONS = {
  dosen: 'master_data_dosen',
  jabatan: 'master_data_jabatan',
  meta: 'master_data_meta',
};

const initialJabatan: JabatanItem[] = [
  { id: 'jab-dekan', nama: 'Dekan', urutan: 1 },
  { id: 'jab-kaprodi', nama: 'Kaprodi', urutan: 2 },
  { id: 'jab-sekprodi', nama: 'Sekprodi', urutan: 3 },
  { id: 'jab-dosen-prodi', nama: 'Dosen Prodi', urutan: 4 },
];

const initialDosen: DosenItem[] = [];

function stripUndefined<T extends object>(obj: T): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  Object.entries(obj).forEach(([k, v]) => {
    if (v !== undefined) out[k] = v;
  });
  return out;
}

function sortJabatan(items: JabatanItem[]): JabatanItem[] {
  return [...items].sort((a, b) => {
    const ua = a.urutan ?? 999;
    const ub = b.urutan ?? 999;
    if (ua !== ub) return ua - ub;
    return a.nama.localeCompare(b.nama, 'id');
  });
}

function sortDosen(items: DosenItem[]): DosenItem[] {
  return [...items].sort((a, b) => a.nama.localeCompare(b.nama, 'id'));
}

interface MasterDataContextValue {
  dosenList: DosenItem[];
  jabatanList: JabatanItem[];
  isLoading: boolean;
  syncError: string | null;
  addDosen: (item: Omit<DosenItem, 'id' | 'updatedAt'>) => void;
  updateDosen: (
    id: string,
    patch: Partial<Omit<DosenItem, 'id'>>
  ) => void;
  deleteDosen: (id: string) => void;
  addJabatan: (nama: string) => void;
  updateJabatan: (id: string, nama: string) => void;
  deleteJabatan: (id: string) => void;
}

const MasterDataContext = createContext<MasterDataContextValue | null>(null);

export function MasterDataProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const [dosenList, setDosenList] = useState<DosenItem[]>(
    isFirebaseConfigured ? [] : sortDosen(initialDosen)
  );
  const [jabatanList, setJabatanList] = useState<JabatanItem[]>(
    isFirebaseConfigured ? [] : sortJabatan(initialJabatan)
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
            ...initialJabatan.map((item) => {
              const { id, ...data } = item;
              return setDoc(
                doc(firestore, COLLECTIONS.jabatan, id),
                stripUndefined(data)
              );
            }),
            setDoc(seedRef, {
              seeded: true,
              seededAt: new Date().toISOString(),
            }),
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

    const unsubJab = onSnapshot(
      collection(firestore, COLLECTIONS.jabatan),
      (snap) => {
        const rows = snap.docs.map((d) => ({
          ...(d.data() as Omit<JabatanItem, 'id'>),
          id: d.id,
        }));
        setJabatanList(sortJabatan(rows.length > 0 ? rows : initialJabatan));
      },
      (err) => setSyncError(err.message)
    );

    const unsubDosen = onSnapshot(
      collection(firestore, COLLECTIONS.dosen),
      (snap) => {
        const rows = snap.docs.map((d) => ({
          ...(d.data() as Omit<DosenItem, 'id'>),
          id: d.id,
        }));
        setDosenList(sortDosen(rows));
        setIsLoading(false);
        setSyncError(null);
      },
      (err) => {
        setSyncError(err.message);
        setIsLoading(false);
      }
    );

    return () => {
      cancelled = true;
      unsubJab();
      unsubDosen();
    };
  }, []);

  const addDosen = (item: Omit<DosenItem, 'id' | 'updatedAt'>) => {
    const id = `dosen-${Date.now()}`;
    const payload: Omit<DosenItem, 'id'> = {
      ...item,
      updatedAt: new Date().toISOString(),
    };
    setDosenList((prev) => sortDosen([{ ...payload, id }, ...prev]));
    if (isFirebaseConfigured && db) {
      setDoc(
        doc(db, COLLECTIONS.dosen, id),
        stripUndefined(payload)
      ).catch((err) => setSyncError(err.message));
    }
  };

  const updateDosen = (
    id: string,
    patch: Partial<Omit<DosenItem, 'id'>>
  ) => {
    const nextPatch = { ...patch, updatedAt: new Date().toISOString() };
    setDosenList((prev) =>
      sortDosen(prev.map((d) => (d.id === id ? { ...d, ...nextPatch } : d)))
    );
    if (isFirebaseConfigured && db) {
      updateDoc(
        doc(db, COLLECTIONS.dosen, id),
        stripUndefined(nextPatch)
      ).catch((err) => setSyncError(err.message));
    }
  };

  const deleteDosen = (id: string) => {
    setDosenList((prev) => prev.filter((d) => d.id !== id));
    if (isFirebaseConfigured && db) {
      deleteDoc(doc(db, COLLECTIONS.dosen, id)).catch((err) =>
        setSyncError(err.message)
      );
    }
  };

  const addJabatan = (nama: string) => {
    const clean = nama.trim();
    if (!clean) return;
    const id = `jab-${Date.now()}`;
    const maxOrder = jabatanList.reduce(
      (max, j) => Math.max(max, j.urutan ?? 0),
      0
    );
    const payload: Omit<JabatanItem, 'id'> = {
      nama: clean,
      urutan: maxOrder + 1,
    };
    setJabatanList((prev) => sortJabatan([...prev, { ...payload, id }]));
    if (isFirebaseConfigured && db) {
      setDoc(
        doc(db, COLLECTIONS.jabatan, id),
        stripUndefined(payload)
      ).catch((err) => setSyncError(err.message));
    }
  };

  const updateJabatan = (id: string, nama: string) => {
    const clean = nama.trim();
    if (!clean) return;
    setJabatanList((prev) =>
      sortJabatan(prev.map((j) => (j.id === id ? { ...j, nama: clean } : j)))
    );
    if (isFirebaseConfigured && db) {
      updateDoc(doc(db, COLLECTIONS.jabatan, id), { nama: clean }).catch(
        (err) => setSyncError(err.message)
      );
    }
  };

  const deleteJabatan = (id: string) => {
    setJabatanList((prev) => prev.filter((j) => j.id !== id));
    if (isFirebaseConfigured && db) {
      deleteDoc(doc(db, COLLECTIONS.jabatan, id)).catch((err) =>
        setSyncError(err.message)
      );
    }
  };

  return (
    <MasterDataContext.Provider
      value={{
        dosenList,
        jabatanList,
        isLoading,
        syncError,
        addDosen,
        updateDosen,
        deleteDosen,
        addJabatan,
        updateJabatan,
        deleteJabatan,
      }}
    >
      {children}
    </MasterDataContext.Provider>
  );
}

export function useMasterData() {
  const ctx = useContext(MasterDataContext);
  if (!ctx) {
    throw new Error('useMasterData must be used inside MasterDataProvider');
  }
  return ctx;
}
