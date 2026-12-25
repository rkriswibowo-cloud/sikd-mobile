import React, { createContext, useContext, useEffect, useState } from 'react';
import {
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import { db, isFirebaseConfigured } from '../../core/firebase';
import type { RenstraDocument } from './types';

const COLLECTION_NAME = 'renstra_fakultas_docs';

function stripUndefined<T extends object>(obj: T): Partial<T> {
  const result: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(obj as Record<string, unknown>)) {
    if (v !== undefined) {
      result[k] = v;
    }
  }
  return result as Partial<T>;
}

interface RenstraContextValue {
  documents: RenstraDocument[];
  isLoading: boolean;
  syncError: string | null;
  addDocument: (
    input: Omit<RenstraDocument, 'id' | 'createdAt' | 'updatedAt'>
  ) => Promise<void>;
  updateDocument: (
    id: string,
    patch: Partial<Omit<RenstraDocument, 'id' | 'createdAt'>>
  ) => Promise<void>;
  deleteDocument: (id: string) => Promise<void>;
}

const RenstraContext = createContext<RenstraContextValue | null>(null);

export function RenstraProvider({ children }: { children: React.ReactNode }) {
  const [documents, setDocuments] = useState<RenstraDocument[]>([]);
  const [isLoading, setIsLoading] = useState(Boolean(isFirebaseConfigured && db));
  const [syncError, setSyncError] = useState<string | null>(null);

  useEffect(() => {
    const firestore = db;
    if (!isFirebaseConfigured || !firestore) {
      setIsLoading(false);
      return;
    }

    const unsub = onSnapshot(
      collection(firestore, COLLECTION_NAME),
      (snap) => {
        const list: RenstraDocument[] = snap.docs.map((d) => {
          const data = d.data() as Partial<RenstraDocument>;
          return {
            id: d.id,
            judul: data.judul ?? 'Dokumen Renstra',
            periode: data.periode ?? '',
            keterangan: data.keterangan,
            lampiran: data.lampiran ?? {
              source: 'drive',
              label: 'Dokumen',
              uriOrUrl: '',
            },
            createdAt: data.createdAt ?? 0,
            updatedAt: data.updatedAt ?? 0,
          };
        });
        list.sort((a, b) => (b.updatedAt || b.createdAt) - (a.updatedAt || a.createdAt));
        setDocuments(list);
        setIsLoading(false);
        setSyncError(null);
      },
      (err) => {
        setSyncError(err.message);
        setIsLoading(false);
      }
    );

    return () => unsub();
  }, []);

  const addDocument = async (
    input: Omit<RenstraDocument, 'id' | 'createdAt' | 'updatedAt'>
  ) => {
    const id = `renstra-${Date.now()}`;
    const now = Date.now();
    const payload: RenstraDocument = {
      ...input,
      id,
      createdAt: now,
      updatedAt: now,
    };

    setDocuments((prev) => [payload, ...prev]);

    if (isFirebaseConfigured && db) {
      await setDoc(doc(db, COLLECTION_NAME, id), stripUndefined(payload));
    }
  };

  const updateDocument = async (
    id: string,
    patch: Partial<Omit<RenstraDocument, 'id' | 'createdAt'>>
  ) => {
    const now = Date.now();
    setDocuments((prev) =>
      prev.map((d) => (d.id === id ? { ...d, ...patch, updatedAt: now } : d))
    );

    if (isFirebaseConfigured && db) {
      await updateDoc(
        doc(db, COLLECTION_NAME, id),
        stripUndefined({ ...patch, updatedAt: now })
      );
    }
  };

  const deleteDocument = async (id: string) => {
    setDocuments((prev) => prev.filter((d) => d.id !== id));

    if (isFirebaseConfigured && db) {
      await deleteDoc(doc(db, COLLECTION_NAME, id));
    }
  };

  return (
    <RenstraContext.Provider
      value={{
        documents,
        isLoading,
        syncError,
        addDocument,
        updateDocument,
        deleteDocument,
      }}
    >
      {children}
    </RenstraContext.Provider>
  );
}

export function useRenstra(): RenstraContextValue {
  const ctx = useContext(RenstraContext);
  if (!ctx) {
    throw new Error('useRenstra must be used within RenstraProvider');
  }
  return ctx;
}
