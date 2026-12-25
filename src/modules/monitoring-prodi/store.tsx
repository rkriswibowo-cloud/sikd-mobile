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
import {
  LAM_INFOKOM_TEMPLATE,
  buildCriteria,
  initialProdiList,
} from './seedData';
import type {
  AmiFinding,
  InvitationAttachment,
  PpeppStage,
  ProdiItem,
} from './types';

const PRODI_COLLECTION = 'monitoring_prodi_list';
const AMI_COLLECTION = 'monitoring_prodi_ami';
const META_COLLECTION = 'monitoring_prodi_meta';

function stripUndefined<T extends object>(obj: T): Partial<T> {
  const result: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(obj as Record<string, unknown>)) {
    if (v !== undefined) {
      result[k] = v;
    }
  }
  return result as Partial<T>;
}

interface MonitoringProdiContextValue {
  prodiList: ProdiItem[];
  amiFindings: AmiFinding[];
  isLoading: boolean;
  syncError: string | null;
  updateProdi: (
    prodiId: string,
    patch: Partial<Omit<ProdiItem, 'id' | 'criteria'>>
  ) => Promise<void>;
  togglePpeppStage: (
    prodiId: string,
    criterionId: string,
    stage: PpeppStage
  ) => Promise<void>;
  updateCriterionDetail: (
    prodiId: string,
    criterionId: string,
    patch: { catatan?: string; lampiran?: InvitationAttachment | null }
  ) => Promise<void>;
  addAmiFinding: (
    input: Omit<AmiFinding, 'id' | 'createdAt' | 'updatedAt'>
  ) => Promise<void>;
  updateAmiFinding: (
    id: string,
    patch: Partial<Omit<AmiFinding, 'id' | 'createdAt'>>
  ) => Promise<void>;
  deleteAmiFinding: (id: string) => Promise<void>;
}

const MonitoringProdiContext =
  createContext<MonitoringProdiContextValue | null>(null);

export function MonitoringProdiProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const [prodiList, setProdiList] = useState<ProdiItem[]>(
    isFirebaseConfigured && db ? [] : initialProdiList
  );
  const [amiFindings, setAmiFindings] = useState<AmiFinding[]>([]);
  const [isLoading, setIsLoading] = useState(Boolean(isFirebaseConfigured && db));
  const [syncError, setSyncError] = useState<string | null>(null);

  useEffect(() => {
    const firestore = db;
    if (!isFirebaseConfigured || !firestore) {
      setIsLoading(false);
      return;
    }

    let cancelled = false;
    let unsubProdi: (() => void) | undefined;
    let unsubAmi: (() => void) | undefined;

    const init = async () => {
      try {
        const metaRef = doc(firestore, META_COLLECTION, 'seeded');
        const metaSnap = await getDoc(metaRef);
        if (!metaSnap.exists()) {
          await Promise.all(
            initialProdiList.map((p) =>
              setDoc(doc(firestore, PRODI_COLLECTION, p.id), stripUndefined(p))
            )
          );
          await setDoc(metaRef, {
            seeded: true,
            seededAt: Date.now(),
            count: initialProdiList.length,
            infokomVersion: 2,
          });
        } else if (metaSnap.data()?.infokomVersion !== 2) {
          const infokomSeeds = initialProdiList.filter(
            (p) => p.lam === 'LAM INFOKOM'
          );
          await Promise.all(
            infokomSeeds.map((p) => {
              const prefix = p.id.replace('prodi-', '');
              return updateDoc(doc(firestore, PRODI_COLLECTION, p.id), {
                criteria: buildCriteria(prefix, LAM_INFOKOM_TEMPLATE),
                updatedAt: Date.now(),
              });
            })
          );
          await updateDoc(metaRef, {
            infokomVersion: 2,
            migratedAt: Date.now(),
          });
        }
      } catch (err) {
        if (!cancelled) {
          setSyncError(
            err instanceof Error
              ? err.message
              : 'Gagal memuat data awal Monitoring Prodi.'
          );
        }
      }

      if (cancelled) return;

      unsubProdi = onSnapshot(
        collection(firestore, PRODI_COLLECTION),
        (snap) => {
          const list = snap.docs.map((d) => ({
            ...(d.data() as ProdiItem),
            id: d.id,
          }));
          list.sort((a, b) => a.nama.localeCompare(b.nama));
          setProdiList(list);
          setIsLoading(false);
          setSyncError(null);
        },
        (err) => {
          setSyncError(err.message);
          setIsLoading(false);
        }
      );

      unsubAmi = onSnapshot(
        collection(firestore, AMI_COLLECTION),
        (snap) => {
          const list = snap.docs.map((d) => ({
            ...(d.data() as AmiFinding),
            id: d.id,
          }));
          list.sort((a, b) => (b.updatedAt || b.createdAt) - (a.updatedAt || a.createdAt));
          setAmiFindings(list);
        },
        (err) => {
          setSyncError(err.message);
        }
      );
    };

    init();

    return () => {
      cancelled = true;
      if (unsubProdi) unsubProdi();
      if (unsubAmi) unsubAmi();
    };
  }, []);

  const persistProdi = async (updated: ProdiItem) => {
    setProdiList((prev) =>
      prev.map((p) => (p.id === updated.id ? updated : p))
    );
    if (isFirebaseConfigured && db) {
      await setDoc(
        doc(db, PRODI_COLLECTION, updated.id),
        stripUndefined(updated)
      );
    }
  };

  const updateProdi = async (
    prodiId: string,
    patch: Partial<Omit<ProdiItem, 'id' | 'criteria'>>
  ) => {
    const target = prodiList.find((p) => p.id === prodiId);
    if (!target) return;
    await persistProdi({
      ...target,
      ...patch,
      updatedAt: Date.now(),
    });
  };

  const togglePpeppStage = async (
    prodiId: string,
    criterionId: string,
    stage: PpeppStage
  ) => {
    const target = prodiList.find((p) => p.id === prodiId);
    if (!target) return;
    const nextCriteria = target.criteria.map((c) =>
      c.id === criterionId
        ? { ...c, stages: { ...c.stages, [stage]: !c.stages[stage] } }
        : c
    );
    await persistProdi({
      ...target,
      criteria: nextCriteria,
      updatedAt: Date.now(),
    });
  };

  const updateCriterionDetail = async (
    prodiId: string,
    criterionId: string,
    patch: { catatan?: string; lampiran?: InvitationAttachment | null }
  ) => {
    const target = prodiList.find((p) => p.id === prodiId);
    if (!target) return;
    const nextCriteria = target.criteria.map((c) => {
      if (c.id !== criterionId) return c;
      const next = { ...c };
      if (patch.catatan !== undefined) next.catatan = patch.catatan;
      if (patch.lampiran === null) {
        delete next.lampiran;
      } else if (patch.lampiran !== undefined) {
        next.lampiran = patch.lampiran;
      }
      return next;
    });
    await persistProdi({
      ...target,
      criteria: nextCriteria,
      updatedAt: Date.now(),
    });
  };

  const addAmiFinding = async (
    input: Omit<AmiFinding, 'id' | 'createdAt' | 'updatedAt'>
  ) => {
    const id = `ami-${Date.now()}`;
    const now = Date.now();
    const payload: AmiFinding = {
      ...input,
      id,
      createdAt: now,
      updatedAt: now,
    };
    setAmiFindings((prev) => [payload, ...prev]);
    if (isFirebaseConfigured && db) {
      await setDoc(doc(db, AMI_COLLECTION, id), stripUndefined(payload));
    }
  };

  const updateAmiFinding = async (
    id: string,
    patch: Partial<Omit<AmiFinding, 'id' | 'createdAt'>>
  ) => {
    const now = Date.now();
    setAmiFindings((prev) =>
      prev.map((a) => (a.id === id ? { ...a, ...patch, updatedAt: now } : a))
    );
    if (isFirebaseConfigured && db) {
      await updateDoc(
        doc(db, AMI_COLLECTION, id),
        stripUndefined({ ...patch, updatedAt: now })
      );
    }
  };

  const deleteAmiFinding = async (id: string) => {
    setAmiFindings((prev) => prev.filter((a) => a.id !== id));
    if (isFirebaseConfigured && db) {
      await deleteDoc(doc(db, AMI_COLLECTION, id));
    }
  };

  return (
    <MonitoringProdiContext.Provider
      value={{
        prodiList,
        amiFindings,
        isLoading,
        syncError,
        updateProdi,
        togglePpeppStage,
        updateCriterionDetail,
        addAmiFinding,
        updateAmiFinding,
        deleteAmiFinding,
      }}
    >
      {children}
    </MonitoringProdiContext.Provider>
  );
}

export function useMonitoringProdi(): MonitoringProdiContextValue {
  const ctx = useContext(MonitoringProdiContext);
  if (!ctx) {
    throw new Error(
      'useMonitoringProdi must be used within MonitoringProdiProvider'
    );
  }
  return ctx;
}
