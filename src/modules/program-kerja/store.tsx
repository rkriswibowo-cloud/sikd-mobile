import React, { createContext, useContext, useEffect, useState } from 'react';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  onSnapshot,
  setDoc,
} from 'firebase/firestore';
import { db, isFirebaseConfigured } from '../../core/firebase';
import { initialProgramKerja } from './seedData';
import type { ProgramKerjaItem, ProgramKerjaStatus } from './types';

const COLLECTION_NAME = 'program_kerja_items';
const META_COLLECTION = 'program_kerja_meta';

function stripUndefined<T extends object>(obj: T): Partial<T> {
  const result: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(obj as Record<string, unknown>)) {
    if (v !== undefined) {
      result[k] = v;
    }
  }
  return result as Partial<T>;
}

interface ProgramKerjaContextValue {
  items: ProgramKerjaItem[];
  isLoading: boolean;
  syncError: string | null;
  addItem: (input: Omit<ProgramKerjaItem, 'id'>) => Promise<void>;
  updateItem: (
    id: string,
    patch: Partial<Omit<ProgramKerjaItem, 'id'>>
  ) => Promise<void>;
  deleteItem: (id: string) => Promise<void>;
  updateStatus: (id: string, status: ProgramKerjaStatus) => Promise<void>;
}

const ProgramKerjaContext = createContext<ProgramKerjaContextValue | null>(
  null
);

export function ProgramKerjaProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const [items, setItems] = useState<ProgramKerjaItem[]>(
    isFirebaseConfigured && db ? [] : initialProgramKerja
  );
  const [isLoading, setIsLoading] = useState(Boolean(isFirebaseConfigured && db));
  const [syncError, setSyncError] = useState<string | null>(null);

  useEffect(() => {
    const firestore = db;
    if (!isFirebaseConfigured || !firestore) {
      setIsLoading(false);
      return;
    }

    let cancelled = false;
    let unsub: (() => void) | undefined;

    const init = async () => {
      try {
        const metaRef = doc(firestore, META_COLLECTION, 'seeded');
        const metaSnap = await getDoc(metaRef);
        if (!metaSnap.exists()) {
          await Promise.all(
            initialProgramKerja.map((item) =>
              setDoc(
                doc(firestore, COLLECTION_NAME, item.id),
                stripUndefined({
                  ...item,
                  createdAt: Date.now(),
                  updatedAt: Date.now(),
                })
              )
            )
          );
          await setDoc(metaRef, {
            seeded: true,
            seededAt: Date.now(),
            count: initialProgramKerja.length,
          });
        }
      } catch (err) {
        if (!cancelled) {
          setSyncError(
            err instanceof Error
              ? err.message
              : 'Gagal memuat data awal Program Kerja.'
          );
        }
      }

      if (cancelled) return;

      unsub = onSnapshot(
        collection(firestore, COLLECTION_NAME),
        (snap) => {
          const list: ProgramKerjaItem[] = snap.docs.map((d) => {
            const data = d.data() as Partial<ProgramKerjaItem>;
            return {
              id: d.id,
              nomorUrut: data.nomorUrut,
              unit: data.unit ?? 'Dekan FTB',
              namaProgram: data.namaProgram ?? '',
              jenisAnggaran: data.jenisAnggaran ?? 'OPEX',
              bulan: data.bulan ?? 'September',
              anggaran: Number(data.anggaran ?? 0),
              realisasiAnggaran:
                typeof data.realisasiAnggaran === 'number'
                  ? data.realisasiAnggaran
                  : undefined,
              keterangan: data.keterangan ?? '',
              status: data.status ?? 'Berjalan',
              createdAt: data.createdAt,
              updatedAt: data.updatedAt,
            };
          });

          list.sort((a, b) => {
            if (a.nomorUrut != null && b.nomorUrut != null) {
              return a.nomorUrut - b.nomorUrut;
            }
            if (a.nomorUrut != null) return -1;
            if (b.nomorUrut != null) return 1;
            return (b.createdAt ?? 0) - (a.createdAt ?? 0);
          });

          setItems(list);
          setIsLoading(false);
          setSyncError(null);
        },
        (err) => {
          setSyncError(err.message);
          setIsLoading(false);
        }
      );
    };

    init();

    return () => {
      cancelled = true;
      if (unsub) unsub();
    };
  }, []);

  const addItem = async (input: Omit<ProgramKerjaItem, 'id'>) => {
    const id = `pk-${Date.now()}`;
    const maxNo = items.reduce(
      (max, it) => (it.nomorUrut && it.nomorUrut > max ? it.nomorUrut : max),
      101
    );
    const payload: ProgramKerjaItem = {
      ...input,
      id,
      nomorUrut: input.nomorUrut ?? maxNo + 1,
      createdAt: Date.now(),
      updatedAt: Date.now(),
    };

    setItems((prev) => [...prev, payload]);

    if (isFirebaseConfigured && db) {
      await setDoc(doc(db, COLLECTION_NAME, id), stripUndefined(payload));
    }
  };

  const updateItem = async (
    id: string,
    patch: Partial<Omit<ProgramKerjaItem, 'id'>>
  ) => {
    const now = Date.now();
    setItems((prev) =>
      prev.map((it) => (it.id === id ? { ...it, ...patch, updatedAt: now } : it))
    );

    if (isFirebaseConfigured && db) {
      await setDoc(
        doc(db, COLLECTION_NAME, id),
        stripUndefined({ ...patch, updatedAt: now }),
        { merge: true }
      );
    }
  };

  const deleteItem = async (id: string) => {
    setItems((prev) => prev.filter((it) => it.id !== id));

    if (isFirebaseConfigured && db) {
      await deleteDoc(doc(db, COLLECTION_NAME, id));
    }
  };

  const updateStatus = async (id: string, status: ProgramKerjaStatus) => {
    await updateItem(id, { status });
  };

  return (
    <ProgramKerjaContext.Provider
      value={{
        items,
        isLoading,
        syncError,
        addItem,
        updateItem,
        deleteItem,
        updateStatus,
      }}
    >
      {children}
    </ProgramKerjaContext.Provider>
  );
}

export function useProgramKerja(): ProgramKerjaContextValue {
  const ctx = useContext(ProgramKerjaContext);
  if (!ctx) {
    throw new Error('useProgramKerja must be used within ProgramKerjaProvider');
  }
  return ctx;
}
