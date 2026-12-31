import React, { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  Linking,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as DocumentPicker from 'expo-document-picker';
import * as FileSystem from 'expo-file-system/legacy';
import { AttachmentPreviewModal } from '../../core/components/AttachmentPreviewModal';
import { Card } from '../../core/components/Card';
import { KeyboardModalWrapper } from '../../core/components/KeyboardModalWrapper';
import { StatusBadge, type BadgeTone } from '../../core/components/StatusBadge';
import { useConfirm } from '../../core/confirmStore';
import type { ModuleScreenProps } from '../../core/moduleTypes';
import { colors, radius, spacing } from '../../core/theme';
import { useToast } from '../../core/toastStore';
import { useResponsive } from '../../core/useResponsive';

const lamInfokomLogo = require('../../../assets/logo-lam-infokom.png');
const lamembaLogo = require('../../../assets/logo-lamemba.png');
import { MonitoringProdiProvider, useMonitoringProdi } from './store';
import {
  PPEPP_STAGES,
  calcProdiProgress,
  type AmiFinding,
  type AmiKategori,
  type AmiStatus,
  type AttachmentSource,
  type CriterionProgress,
  type InvitationAttachment,
  type ProdiItem,
} from './types';

type MainTab = 'prodi' | 'ami';

const STATUS_AKREDITASI_OPTIONS = [
  'Terakreditasi Pertama',
  'Terakreditasi',
  'Terakreditasi Unggul',
  'Baik',
  'Baik Sekali',
  'Unggul',
] as const;

const amiKategoriTone: Record<AmiKategori, BadgeTone> = {
  Mayor: 'danger',
  Minor: 'warning',
  Observasi: 'info',
};

const amiStatusTone: Record<AmiStatus, BadgeTone> = {
  Open: 'danger',
  Proses: 'warning',
  Selesai: 'success',
};

async function readAssetAsDataUri(
  uri: string,
  mimeType: string
): Promise<string> {
  if (uri.startsWith('data:')) return uri;
  if (Platform.OS === 'web') {
    const response = await fetch(uri);
    const blob = await response.blob();
    return await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onloadend = () => {
        if (typeof reader.result === 'string') resolve(reader.result);
        else reject(new Error('Gagal membaca file'));
      };
      reader.onerror = () => reject(new Error('Gagal membaca file'));
      reader.readAsDataURL(blob);
    });
  }
  const base64 = await FileSystem.readAsStringAsync(uri, {
    encoding: FileSystem.EncodingType.Base64,
  });
  return `data:${mimeType};base64,${base64}`;
}

function MonitoringProdiContent({ onNavigateBack }: ModuleScreenProps) {
  const {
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
  } = useMonitoringProdi();
  const { confirm } = useConfirm();
  const { showToast } = useToast();
  const { isWebDesktop, isWebTwoCol } = useResponsive();

  const [mainTab, setMainTab] = useState<MainTab>('prodi');
  const [selectedProdiId, setSelectedProdiId] = useState<string | null>(null);
  const [amiFilterProdi, setAmiFilterProdi] = useState<string>('ALL');
  const [previewAttachment, setPreviewAttachment] =
    useState<InvitationAttachment | null>(null);

  // Modal Edit Profil Akreditasi Prodi
  const [editProdi, setEditProdi] = useState<ProdiItem | null>(null);
  const [draftStatusAkre, setDraftStatusAkre] = useState('');
  const [draftNomorSk, setDraftNomorSk] = useState('');
  const [draftBerlaku, setDraftBerlaku] = useState('');
  const [draftTarget, setDraftTarget] = useState('');
  const [openDropdown, setOpenDropdown] = useState<'status' | 'target' | null>(
    null
  );

  // Modal Catatan & Bukti Kriteria
  const [editingCriterion, setEditingCriterion] = useState<{
    prodiId: string;
    criterion: CriterionProgress;
  } | null>(null);
  const [critCatatan, setCritCatatan] = useState('');
  const [critSourceMode, setCritSourceMode] = useState<'none' | AttachmentSource>('none');
  const [critPickedFile, setCritPickedFile] =
    useState<InvitationAttachment | null>(null);
  const [critDriveUrl, setCritDriveUrl] = useState('');
  const [critDriveLabel, setCritDriveLabel] = useState('');

  // Modal CRUD Temuan AMI
  const [amiModalVisible, setAmiModalVisible] = useState(false);
  const [editingAmiId, setEditingAmiId] = useState<string | null>(null);
  const [amiProdiId, setAmiProdiId] = useState('');
  const [amiKategori, setAmiKategori] = useState<AmiKategori>('Minor');
  const [amiDeskripsi, setAmiDeskripsi] = useState('');
  const [amiRencana, setAmiRencana] = useState('');
  const [amiPic, setAmiPic] = useState('');
  const [amiTenggat, setAmiTenggat] = useState('');
  const [amiStatus, setAmiStatus] = useState<AmiStatus>('Open');

  const selectedProdi = useMemo(
    () => prodiList.find((p) => p.id === selectedProdiId) ?? null,
    [prodiList, selectedProdiId]
  );

  const summary = useMemo(() => {
    const infokom = prodiList.filter((p) => p.lam === 'LAM INFOKOM').length;
    const lamemba = prodiList.filter((p) => p.lam === 'LAMEMBA').length;
    const avgPct =
      prodiList.length > 0
        ? Math.round(
            prodiList.reduce((acc, p) => acc + calcProdiProgress(p).percent, 0) /
              prodiList.length
          )
        : 0;
    const openAmi = amiFindings.filter((a) => a.status !== 'Selesai').length;
    return { total: prodiList.length, infokom, lamemba, avgPct, openAmi };
  }, [prodiList, amiFindings]);

  const filteredAmi = useMemo(() => {
    if (amiFilterProdi === 'ALL') return amiFindings;
    return amiFindings.filter((a) => a.prodiId === amiFilterProdi);
  }, [amiFindings, amiFilterProdi]);

  const getProdiName = (id: string) =>
    prodiList.find((p) => p.id === id)?.nama ?? 'Prodi';

  // --- Handlers: Edit Prodi Akreditasi ---
  const openEditProdi = (p: ProdiItem) => {
    setEditProdi(p);
    setDraftStatusAkre(p.statusAkreditasi);
    setDraftNomorSk(p.nomorSk ?? '');
    setDraftBerlaku(p.berlakuHingga ?? '');
    setDraftTarget(p.targetPeringkat ?? '');
  };

  const handleSaveProdi = async () => {
    if (!editProdi) return;
    if (!draftStatusAkre.trim()) {
      showToast('Status akreditasi wajib diisi.', 'error');
      return;
    }
    try {
      await updateProdi(editProdi.id, {
        statusAkreditasi: draftStatusAkre.trim(),
        nomorSk: draftNomorSk.trim() || undefined,
        berlakuHingga: draftBerlaku.trim() || undefined,
        targetPeringkat: draftTarget.trim() || undefined,
      });
      setEditProdi(null);
      showToast('Info akreditasi prodi diperbarui.', 'success');
    } catch {
      showToast('Gagal menyimpan info akreditasi.', 'error');
    }
  };

  // --- Handlers: Criterion Catatan & Bukti ---
  const openCriterionModal = (prodiId: string, criterion: CriterionProgress) => {
    setEditingCriterion({ prodiId, criterion });
    setCritCatatan(criterion.catatan ?? '');
    if (criterion.lampiran?.source === 'file') {
      setCritSourceMode('file');
      setCritPickedFile(criterion.lampiran);
      setCritDriveUrl('');
      setCritDriveLabel('');
    } else if (criterion.lampiran?.source === 'drive') {
      setCritSourceMode('drive');
      setCritDriveUrl(criterion.lampiran.uriOrUrl);
      setCritDriveLabel(criterion.lampiran.label);
      setCritPickedFile(null);
    } else {
      setCritSourceMode('none');
      setCritPickedFile(null);
      setCritDriveUrl('');
      setCritDriveLabel('');
    }
  };

  const handlePickCriterionFile = async () => {
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: [
          'application/pdf',
          'application/msword',
          'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
          'image/*',
        ],
        copyToCacheDirectory: true,
      });
      if (!result.canceled && result.assets[0]) {
        const asset = result.assets[0];
        if (asset.size && asset.size > 700 * 1024) {
          showToast(
            'Maks. 700 KB untuk upload langsung. Gunakan URL Google Drive untuk file besar.',
            'error'
          );
          return;
        }
        const mime = asset.mimeType || 'application/octet-stream';
        const dataUri = await readAssetAsDataUri(asset.uri, mime);
        if (dataUri.length > 950000) {
          showToast(
            'Ukuran file terlalu besar. Gunakan URL Google Drive.',
            'error'
          );
          return;
        }
        setCritPickedFile({
          source: 'file',
          label: asset.name,
          uriOrUrl: dataUri,
          mimeType: mime,
        });
        showToast('Bukti berhasil dipilih.', 'success');
      }
    } catch {
      showToast('Gagal membaca file dari perangkat.', 'error');
    }
  };

  const handleSaveCriterion = async () => {
    if (!editingCriterion) return;
    let lampiran: InvitationAttachment | null = null;
    if (critSourceMode === 'file') {
      if (critPickedFile) lampiran = critPickedFile;
    } else if (critSourceMode === 'drive') {
      const trimmed = critDriveUrl.trim();
      if (!trimmed || !/^https?:\/\//i.test(trimmed)) {
        showToast('Masukkan URL Google Drive yang valid (https://...).', 'error');
        return;
      }
      lampiran = {
        source: 'drive',
        label: critDriveLabel.trim() || `Bukti ${editingCriterion.criterion.code}`,
        uriOrUrl: trimmed,
      };
    }

    try {
      await updateCriterionDetail(
        editingCriterion.prodiId,
        editingCriterion.criterion.id,
        {
          catatan: critCatatan.trim(),
          lampiran,
        }
      );
      setEditingCriterion(null);
      showToast('Catatan & bukti kriteria tersimpan.', 'success');
    } catch {
      showToast('Gagal menyimpan detail kriteria.', 'error');
    }
  };

  const handleOpenEvidence = async (att: InvitationAttachment) => {
    if (att.source === 'drive') {
      const supported = await Linking.canOpenURL(att.uriOrUrl);
      if (supported) {
        await Linking.openURL(att.uriOrUrl);
      } else {
        setPreviewAttachment(att);
      }
      return;
    }
    setPreviewAttachment(att);
  };

  // --- Handlers: AMI Findings CRUD ---
  const openAddAmi = () => {
    setEditingAmiId(null);
    setAmiProdiId(
      amiFilterProdi !== 'ALL' ? amiFilterProdi : (prodiList[0]?.id ?? '')
    );
    setAmiKategori('Minor');
    setAmiDeskripsi('');
    setAmiRencana('');
    setAmiPic('');
    setAmiTenggat('');
    setAmiStatus('Open');
    setAmiModalVisible(true);
  };

  const openEditAmi = (item: AmiFinding) => {
    setEditingAmiId(item.id);
    setAmiProdiId(item.prodiId);
    setAmiKategori(item.kategori);
    setAmiDeskripsi(item.deskripsi);
    setAmiRencana(item.rencanaPerbaikan);
    setAmiPic(item.pic);
    setAmiTenggat(item.tenggat);
    setAmiStatus(item.status);
    setAmiModalVisible(true);
  };

  const handleSaveAmi = async () => {
    if (!amiProdiId) {
      showToast('Pilih Program Studi terlebih dahulu.', 'error');
      return;
    }
    if (!amiDeskripsi.trim()) {
      showToast('Deskripsi temuan AMI wajib diisi.', 'error');
      return;
    }
    const payload = {
      prodiId: amiProdiId,
      kategori: amiKategori,
      deskripsi: amiDeskripsi.trim(),
      rencanaPerbaikan: amiRencana.trim(),
      pic: amiPic.trim() || 'Kaprodi / GKM',
      tenggat: amiTenggat.trim() || '-',
      status: amiStatus,
    };
    try {
      if (editingAmiId) {
        await updateAmiFinding(editingAmiId, payload);
        showToast('Temuan AMI berhasil diperbarui.', 'success');
      } else {
        await addAmiFinding(payload);
        showToast('Temuan AMI baru ditambahkan.', 'success');
      }
      setAmiModalVisible(false);
    } catch {
      showToast('Gagal menyimpan temuan AMI.', 'error');
    }
  };

  const handleDeleteAmi = (item: AmiFinding) => {
    confirm({
      title: 'Hapus Temuan AMI?',
      message: `Temuan pada Prodi ${getProdiName(item.prodiId)} akan dihapus permanen.`,
      confirmLabel: 'Ya, Hapus',
      cancelLabel: 'Batal',
      tone: 'danger',
      icon: 'trash-outline',
      onConfirm: async () => {
        try {
          await deleteAmiFinding(item.id);
          showToast('Temuan AMI berhasil dihapus.', 'success');
        } catch {
          showToast('Gagal menghapus temuan AMI.', 'error');
        }
      },
    });
  };

  return (
    <View style={styles.root}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity
          onPress={() => {
            if (selectedProdi) {
              setSelectedProdiId(null);
            } else {
              onNavigateBack();
            }
          }}
          style={styles.backBtn}
        >
          <Ionicons name="arrow-back" size={20} color={colors.primary} />
        </TouchableOpacity>
        <View style={{ flex: 1 }}>
          <Text style={styles.headerTitle} numberOfLines={1}>
            {selectedProdi ? selectedProdi.nama : 'Monitoring Prodi'}
          </Text>
          <Text style={styles.headerSubtitle} numberOfLines={1}>
            {selectedProdi
              ? `${selectedProdi.lam} • ${selectedProdi.criteria.length} Kriteria PPEPP`
              : 'Standar SN-Dikti • PPEPP LAM INFOKOM & LAMEMBA'}
          </Text>
        </View>
        {!selectedProdi && mainTab === 'ami' ? (
          <TouchableOpacity
            style={styles.addBtn}
            onPress={openAddAmi}
            activeOpacity={0.85}
          >
            <Ionicons name="add" size={18} color="#FFFFFF" />
            <Text style={styles.addBtnText}>Temuan</Text>
          </TouchableOpacity>
        ) : null}
      </View>

      {/* Top Tabs (only when not inside a specific prodi checklist) */}
      {!selectedProdi ? (
        <View style={styles.tabBar}>
          {(
            [
              { id: 'prodi', label: 'Prodi & PPEPP', icon: 'school-outline' },
              {
                id: 'ami',
                label: `Temuan AMI (${summary.openAmi})`,
                icon: 'clipboard-outline',
              },
            ] as const
          ).map((tab) => {
            const active = mainTab === tab.id;
            return (
              <TouchableOpacity
                key={tab.id}
                style={[styles.tabBtn, active && styles.tabBtnActive]}
                onPress={() => setMainTab(tab.id)}
              >
                <Ionicons
                  name={tab.icon}
                  size={16}
                  color={active ? '#FFFFFF' : colors.textSecondary}
                />
                <Text style={[styles.tabText, active && styles.tabTextActive]}>
                  {tab.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      ) : null}

      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        {syncError ? (
          <View style={styles.errorBanner}>
            <Ionicons name="warning-outline" size={16} color={colors.danger} />
            <Text style={styles.errorBannerText}>{syncError}</Text>
          </View>
        ) : null}

        {isLoading ? (
          <View style={styles.loadingWrap}>
            <ActivityIndicator size="large" color={colors.primary} />
            <Text style={styles.loadingText}>Memuat data Monitoring Prodi...</Text>
          </View>
        ) : selectedProdi ? (
          /* ---------------- DETAIL CHECKLIST PPEPP ---------------- */
          (() => {
            const prog = calcProdiProgress(selectedProdi);
            const isLamemba = selectedProdi.lam === 'LAMEMBA';
            return (
              <View style={{ gap: spacing.md }}>
                <View
                  style={[
                    styles.prodiHero,
                    isLamemba
                      ? {
                          backgroundColor: '#FEF3C7',
                          borderWidth: 1.5,
                          borderColor: '#F59E0B',
                        }
                      : {
                          backgroundColor: '#0D2B5C',
                          borderWidth: 1,
                          borderColor: '#2563EB',
                        },
                  ]}
                >
                  <View style={styles.prodiHeroTop}>
                    <View
                      style={{
                        backgroundColor: '#FFFFFF',
                        paddingHorizontal: 10,
                        paddingVertical: 5,
                        borderRadius: 10,
                        flexDirection: 'row',
                        alignItems: 'center',
                        gap: 6,
                      }}
                    >
                      <Image
                        source={isLamemba ? lamembaLogo : lamInfokomLogo}
                        style={
                          isLamemba
                            ? { width: 82, height: 30 }
                            : { width: 28, height: 34 }
                        }
                        resizeMode="contain"
                      />
                      {!isLamemba ? (
                        <Text
                          style={{
                            fontSize: 11,
                            fontWeight: '800',
                            color: '#1D5EA8',
                          }}
                        >
                          LAM INFOKOM
                        </Text>
                      ) : null}
                    </View>
                    <Text
                      style={[
                        styles.prodiHeroPct,
                        isLamemba && { color: '#78350F' },
                      ]}
                    >
                      {prog.percent}%
                    </Text>
                  </View>
                  <Text
                    style={[
                      styles.prodiHeroTitle,
                      isLamemba && { color: '#78350F' },
                    ]}
                  >
                    {selectedProdi.jenjang} {selectedProdi.nama}
                  </Text>
                  <Text
                    style={[
                      styles.prodiHeroSub,
                      isLamemba && { color: '#92400E' },
                    ]}
                  >
                    Status: {selectedProdi.statusAkreditasi}
                    {selectedProdi.berlakuHingga
                      ? ` • s.d. ${selectedProdi.berlakuHingga}`
                      : ''}
                  </Text>
                  <View
                    style={[
                      styles.progressTrackDark,
                      isLamemba && { backgroundColor: '#FDE68A' },
                    ]}
                  >
                    <View
                      style={[
                        styles.progressFillDark,
                        {
                          width: `${prog.percent}%`,
                          backgroundColor: isLamemba ? '#D97706' : '#60A5FA',
                        },
                      ]}
                    />
                  </View>
                  <Text
                    style={[
                      styles.prodiHeroMeta,
                      isLamemba && { color: '#92400E' },
                    ]}
                  >
                    {prog.done} dari {prog.total} tahapan PPEPP terpenuhi •
                    Ketuk P1–P4 di bawah untuk memperbarui status
                  </Text>
                </View>

                <View style={styles.legendRow}>
                  {PPEPP_STAGES.map((st) => (
                    <Text key={st.key} style={styles.legendItem}>
                      <Text style={styles.legendBold}>{st.short}</Text>:{' '}
                      {st.label}
                    </Text>
                  ))}
                </View>

                {selectedProdi.criteria.map((c) => {
                  const doneCount = PPEPP_STAGES.filter(
                    (s) => c.stages[s.key]
                  ).length;
                  return (
                    <Card key={c.id} style={styles.critCard}>
                      <View style={styles.critTopRow}>
                        <View style={styles.critCodeBadge}>
                          <Text style={styles.critCodeText}>{c.code}</Text>
                        </View>
                        <View style={{ flex: 1 }}>
                          <Text style={styles.critTitle}>{c.title}</Text>
                          {c.description ? (
                            <Text
                              style={{
                                fontSize: 11,
                                color: colors.textSecondary,
                                marginTop: 2,
                              }}
                            >
                              {c.description}
                            </Text>
                          ) : null}
                        </View>
                        <View
                          style={[
                            styles.critCountBadge,
                            doneCount === 5 && {
                              backgroundColor: colors.successBg,
                            },
                          ]}
                        >
                          <Text
                            style={[
                              styles.critCountText,
                              doneCount === 5 && { color: colors.success },
                            ]}
                          >
                            {doneCount}/5
                          </Text>
                        </View>
                      </View>

                      <View style={styles.stageRow}>
                        {PPEPP_STAGES.map((st) => {
                          const checked = c.stages[st.key];
                          return (
                            <TouchableOpacity
                              key={st.key}
                              style={[
                                styles.stageBtn,
                                checked && styles.stageBtnDone,
                              ]}
                              onPress={() =>
                                togglePpeppStage(selectedProdi.id, c.id, st.key)
                              }
                              activeOpacity={0.8}
                            >
                              <Ionicons
                                name={
                                  checked
                                    ? 'checkmark-circle'
                                    : 'ellipse-outline'
                                }
                                size={15}
                                color={checked ? '#FFFFFF' : colors.textMuted}
                              />
                              <Text
                                style={[
                                  styles.stageBtnText,
                                  checked && { color: '#FFFFFF' },
                                ]}
                              >
                                {st.short}
                              </Text>
                            </TouchableOpacity>
                          );
                        })}
                      </View>

                      {c.catatan ? (
                        <Text style={styles.critNote}>{c.catatan}</Text>
                      ) : null}

                      <View style={styles.critActions}>
                        <TouchableOpacity
                          style={styles.critActionBtn}
                          onPress={() =>
                            openCriterionModal(selectedProdi.id, c)
                          }
                        >
                          <Ionicons
                            name="create-outline"
                            size={15}
                            color={colors.primary}
                          />
                          <Text style={styles.critActionText}>
                            {c.catatan || c.lampiran
                              ? 'Edit Catatan / Bukti'
                              : 'Catatan & Bukti'}
                          </Text>
                        </TouchableOpacity>
                        {c.lampiran ? (
                          <TouchableOpacity
                            style={[
                              styles.critActionBtn,
                              { backgroundColor: colors.secondaryLight },
                            ]}
                            onPress={() => handleOpenEvidence(c.lampiran!)}
                          >
                            <Ionicons
                              name="eye-outline"
                              size={15}
                              color={colors.secondary}
                            />
                            <Text
                              style={[
                                styles.critActionText,
                                { color: colors.secondary },
                              ]}
                            >
                              Preview Bukti
                            </Text>
                          </TouchableOpacity>
                        ) : null}
                      </View>
                    </Card>
                  );
                })}
              </View>
            );
          })()
        ) : mainTab === 'prodi' ? (
          /* ---------------- PRODI LIST ---------------- */
          <>
            <View style={styles.statsGrid}>
              <View
                style={[styles.statCard, { borderLeftColor: colors.primary }]}
              >
                <Text style={styles.statValue}>{summary.total}</Text>
                <Text style={styles.statLabel}>Total Prodi</Text>
              </View>
              <View
                style={[styles.statCard, { borderLeftColor: colors.primaryBright }]}
              >
                <Text style={styles.statValue}>{summary.infokom}</Text>
                <Text style={styles.statLabel}>LAM INFOKOM</Text>
              </View>
              <View
                style={[styles.statCard, { borderLeftColor: colors.secondary }]}
              >
                <Text style={[styles.statValue, { color: colors.secondary }]}>
                  {summary.lamemba}
                </Text>
                <Text style={styles.statLabel}>LAMEMBA</Text>
              </View>
              <View
                style={[styles.statCard, { borderLeftColor: colors.success }]}
              >
                <Text style={[styles.statValue, { color: colors.success }]}>
                  {summary.avgPct}%
                </Text>
                <Text style={styles.statLabel}>Rata-rata PPEPP</Text>
              </View>
            </View>

            <View style={isWebDesktop ? styles.webGrid : styles.listCol}>
              {prodiList.map((p) => {
                const prog = calcProdiProgress(p);
                const isLamemba = p.lam === 'LAMEMBA';
                return (
                  <Card
                    key={p.id}
                    style={{
                      ...styles.prodiCard,
                      ...(isWebDesktop
                        ? {
                            width: isWebTwoCol ? '48.5%' : '100%',
                            flexGrow: 1,
                          }
                        : {}),
                      backgroundColor: isLamemba ? '#FEF9E3' : '#EBF3FD',
                      borderWidth: 1.2,
                      borderColor: isLamemba ? '#F5C84B' : '#B6D4F8',
                    }}
                  >
                    <View style={styles.prodiTopRow}>
                      <View
                        style={{
                          flexDirection: 'row',
                          alignItems: 'center',
                          gap: 8,
                          backgroundColor: '#FFFFFF',
                          paddingHorizontal: 10,
                          paddingVertical: 5,
                          borderRadius: 10,
                          borderWidth: 1,
                          borderColor: isLamemba ? '#F7DC88' : '#CFE2FB',
                        }}
                      >
                        <Image
                          source={isLamemba ? lamembaLogo : lamInfokomLogo}
                          style={
                            isLamemba
                              ? { width: 84, height: 30 }
                              : { width: 28, height: 34 }
                          }
                          resizeMode="contain"
                        />
                        {!isLamemba ? (
                          <Text
                            style={{
                              fontSize: 10,
                              fontWeight: '800',
                              color: '#1D5EA8',
                            }}
                          >
                            LAM INFOKOM
                          </Text>
                        ) : null}
                      </View>
                      <StatusBadge
                        label={p.statusAkreditasi}
                        tone={
                          p.statusAkreditasi.toLowerCase().includes('baik')
                            ? 'success'
                            : p.statusAkreditasi.toLowerCase().includes('pertama')
                              ? 'warning'
                              : 'info'
                        }
                      />
                    </View>

                    <Text
                      style={[
                        styles.prodiName,
                        { color: isLamemba ? '#78350F' : '#0D2B5C' },
                      ]}
                    >
                      {p.jenjang} {p.nama}
                    </Text>

                    <View style={styles.prodiMetaRow}>
                      <Text
                        style={[
                          styles.prodiMetaText,
                          { color: isLamemba ? '#92400E' : '#33588A' },
                        ]}
                      >
                        {p.criteria.length} Kriteria PPEPP
                      </Text>
                      {p.berlakuHingga ? (
                        <Text
                          style={[
                            styles.prodiMetaText,
                            { color: isLamemba ? '#92400E' : '#33588A' },
                          ]}
                        >
                          Berlaku s.d. {p.berlakuHingga}
                        </Text>
                      ) : null}
                    </View>

                    <View style={{ gap: 4 }}>
                      <View style={styles.progressHeader}>
                        <Text
                          style={[
                            styles.progressLabel,
                            { color: isLamemba ? '#92400E' : '#33588A' },
                          ]}
                        >
                          Kesiapan PPEPP
                        </Text>
                        <Text
                          style={[
                            styles.progressValue,
                            { color: isLamemba ? '#78350F' : '#0D2B5C' },
                          ]}
                        >
                          {prog.percent}% ({prog.done}/{prog.total})
                        </Text>
                      </View>
                      <View
                        style={[
                          styles.progressTrack,
                          {
                            backgroundColor: isLamemba
                              ? '#FDE68A'
                              : '#CFE2FB',
                          },
                        ]}
                      >
                        <View
                          style={[
                            styles.progressFill,
                            {
                              width: `${prog.percent}%`,
                              backgroundColor: isLamemba
                                ? '#D97706'
                                : '#1D5EA8',
                            },
                          ]}
                        />
                      </View>
                    </View>

                    <View style={styles.prodiActions}>
                      <TouchableOpacity
                        style={[
                          styles.openBtn,
                          {
                            backgroundColor: isLamemba
                              ? '#B45309'
                              : '#1D5EA8',
                          },
                        ]}
                        onPress={() => setSelectedProdiId(p.id)}
                        activeOpacity={0.85}
                      >
                        <Ionicons
                          name="checkmark-done-outline"
                          size={16}
                          color="#FFFFFF"
                        />
                        <Text style={styles.openBtnText}>
                          Buka Checklist PPEPP
                        </Text>
                      </TouchableOpacity>
                      <TouchableOpacity
                        style={[
                          styles.iconEditBtn,
                          {
                            backgroundColor: '#FFFFFF',
                            borderWidth: 1,
                            borderColor: isLamemba ? '#F5C84B' : '#B6D4F8',
                          },
                        ]}
                        onPress={() => openEditProdi(p)}
                      >
                        <Ionicons
                          name="create-outline"
                          size={17}
                          color={isLamemba ? '#B45309' : '#1D5EA8'}
                        />
                      </TouchableOpacity>
                    </View>
                  </Card>
                );
              })}
            </View>
          </>
        ) : (
          /* ---------------- TEMUAN AMI & RTL ---------------- */
          <View style={{ gap: spacing.md }}>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={{ gap: spacing.xs }}
            >
              <TouchableOpacity
                style={[
                  styles.filterChip,
                  amiFilterProdi === 'ALL' && styles.filterChipActive,
                ]}
                onPress={() => setAmiFilterProdi('ALL')}
              >
                <Text
                  style={[
                    styles.filterChipText,
                    amiFilterProdi === 'ALL' && styles.filterChipTextActive,
                  ]}
                >
                  Semua Prodi
                </Text>
              </TouchableOpacity>
              {prodiList.map((p) => {
                const active = amiFilterProdi === p.id;
                return (
                  <TouchableOpacity
                    key={p.id}
                    style={[
                      styles.filterChip,
                      active && styles.filterChipActive,
                    ]}
                    onPress={() => setAmiFilterProdi(p.id)}
                  >
                    <Text
                      style={[
                        styles.filterChipText,
                        active && styles.filterChipTextActive,
                      ]}
                    >
                      {p.nama}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>

            {filteredAmi.length === 0 ? (
              <Card style={styles.emptyCard}>
                <Ionicons
                  name="clipboard-outline"
                  size={36}
                  color={colors.textMuted}
                />
                <Text style={styles.emptyTitle}>Belum Ada Temuan AMI</Text>
                <Text style={styles.emptySub}>
                  Klik tombol + Temuan di kanan atas untuk mencatat temuan Audit
                  Mutu Internal dan rencana tindak lanjut.
                </Text>
              </Card>
            ) : (
              filteredAmi.map((item) => (
                <Card key={item.id} style={styles.amiCard}>
                  <View style={styles.prodiTopRow}>
                    <View style={styles.badgeGroup}>
                      <View style={styles.lamBadge}>
                        <Text style={styles.lamBadgeText}>
                          {getProdiName(item.prodiId)}
                        </Text>
                      </View>
                      <StatusBadge
                        label={item.kategori}
                        tone={amiKategoriTone[item.kategori]}
                      />
                    </View>
                    <StatusBadge
                      label={item.status}
                      tone={amiStatusTone[item.status]}
                    />
                  </View>
                  <Text style={styles.amiDesc}>{item.deskripsi}</Text>
                  {item.rencanaPerbaikan ? (
                    <View style={styles.rtlBox}>
                      <Text style={styles.rtlLabel}>Rencana Tindak Lanjut:</Text>
                      <Text style={styles.rtlText}>{item.rencanaPerbaikan}</Text>
                    </View>
                  ) : null}
                  <Text style={styles.amiMeta}>
                    PIC: {item.pic} • Tenggat: {item.tenggat}
                  </Text>
                  <View style={styles.amiActions}>
                    <TouchableOpacity
                      style={styles.critActionBtn}
                      onPress={() => openEditAmi(item)}
                    >
                      <Ionicons
                        name="create-outline"
                        size={15}
                        color={colors.primary}
                      />
                      <Text style={styles.critActionText}>Edit</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={[
                        styles.critActionBtn,
                        { backgroundColor: colors.dangerBg },
                      ]}
                      onPress={() => handleDeleteAmi(item)}
                    >
                      <Ionicons
                        name="trash-outline"
                        size={15}
                        color={colors.danger}
                      />
                      <Text
                        style={[
                          styles.critActionText,
                          { color: colors.danger },
                        ]}
                      >
                        Hapus
                      </Text>
                    </TouchableOpacity>
                  </View>
                </Card>
              ))
            )}
          </View>
        )}
      </ScrollView>

      {/* Modal Edit Akreditasi Prodi */}
      <Modal
        visible={Boolean(editProdi)}
        animationType="slide"
        transparent
        onRequestClose={() => setEditProdi(null)}
      >
        <KeyboardModalWrapper style={styles.modalBackdrop}>
          <View style={styles.modalSheet}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>
                Edit Akreditasi • {editProdi?.nama}
              </Text>
              <TouchableOpacity onPress={() => { setEditProdi(null); setOpenDropdown(null); }}>
                <Ionicons name="close" size={22} color={colors.textSecondary} />
              </TouchableOpacity>
            </View>
            <ScrollView
              contentContainerStyle={styles.formGap}
              keyboardShouldPersistTaps="handled"
            >
              <Text style={styles.fieldLabel}>Status / Peringkat Akreditasi *</Text>
              <TouchableOpacity
                style={styles.input}
                activeOpacity={0.8}
                onPress={() =>
                  setOpenDropdown((prev) =>
                    prev === 'status' ? null : 'status'
                  )
                }
              >
                <View
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                  }}
                >
                  <Text
                    style={{
                      fontSize: 14,
                      color: draftStatusAkre
                        ? colors.textPrimary
                        : colors.textMuted,
                    }}
                  >
                    {draftStatusAkre || 'Pilih Status Akreditasi'}
                  </Text>
                  <Ionicons
                    name={
                      openDropdown === 'status' ? 'chevron-up' : 'chevron-down'
                    }
                    size={18}
                    color={colors.textSecondary}
                  />
                </View>
              </TouchableOpacity>
              {openDropdown === 'status' ? (
                <View
                  style={{
                    backgroundColor: colors.surface,
                    borderWidth: 1,
                    borderColor: colors.border,
                    borderRadius: radius.sm,
                    overflow: 'hidden',
                    marginTop: 2,
                  }}
                >
                  {STATUS_AKREDITASI_OPTIONS.map((opt, idx) => {
                    const active = draftStatusAkre === opt;
                    return (
                      <TouchableOpacity
                        key={opt}
                        style={{
                          flexDirection: 'row',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          paddingHorizontal: spacing.md,
                          paddingVertical: 11,
                          backgroundColor: active
                            ? colors.primaryLight
                            : colors.surface,
                          borderTopWidth: idx === 0 ? 0 : 1,
                          borderTopColor: colors.border,
                        }}
                        onPress={() => {
                          setDraftStatusAkre(opt);
                          setOpenDropdown(null);
                        }}
                      >
                        <Text
                          style={{
                            fontSize: 13,
                            fontWeight: active ? '700' : '500',
                            color: active ? colors.primary : colors.textPrimary,
                          }}
                        >
                          {opt}
                        </Text>
                        {active ? (
                          <Ionicons
                            name="checkmark"
                            size={16}
                            color={colors.primary}
                          />
                        ) : null}
                      </TouchableOpacity>
                    );
                  })}
                </View>
              ) : null}

              <Text style={styles.fieldLabel}>Nomor SK Akreditasi</Text>
              <TextInput
                value={draftNomorSk}
                onChangeText={setDraftNomorSk}
                placeholder="Opsional"
                placeholderTextColor={colors.textMuted}
                style={styles.input}
              />
              <Text style={styles.fieldLabel}>Berlaku Hingga</Text>
              <TextInput
                value={draftBerlaku}
                onChangeText={setDraftBerlaku}
                placeholder="Contoh: 12 Mei 2030"
                placeholderTextColor={colors.textMuted}
                style={styles.input}
              />

              <Text style={styles.fieldLabel}>Target Peringkat Berikutnya</Text>
              <TouchableOpacity
                style={styles.input}
                activeOpacity={0.8}
                onPress={() =>
                  setOpenDropdown((prev) =>
                    prev === 'target' ? null : 'target'
                  )
                }
              >
                <View
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                  }}
                >
                  <Text
                    style={{
                      fontSize: 14,
                      color: draftTarget
                        ? colors.textPrimary
                        : colors.textMuted,
                    }}
                  >
                    {draftTarget || 'Pilih Target Akreditasi Selanjutnya'}
                  </Text>
                  <Ionicons
                    name={
                      openDropdown === 'target' ? 'chevron-up' : 'chevron-down'
                    }
                    size={18}
                    color={colors.textSecondary}
                  />
                </View>
              </TouchableOpacity>
              {openDropdown === 'target' ? (
                <View
                  style={{
                    backgroundColor: colors.surface,
                    borderWidth: 1,
                    borderColor: colors.border,
                    borderRadius: radius.sm,
                    overflow: 'hidden',
                    marginTop: 2,
                  }}
                >
                  {STATUS_AKREDITASI_OPTIONS.map((opt, idx) => {
                    const active = draftTarget === opt;
                    return (
                      <TouchableOpacity
                        key={opt}
                        style={{
                          flexDirection: 'row',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          paddingHorizontal: spacing.md,
                          paddingVertical: 11,
                          backgroundColor: active
                            ? colors.primaryLight
                            : colors.surface,
                          borderTopWidth: idx === 0 ? 0 : 1,
                          borderTopColor: colors.border,
                        }}
                        onPress={() => {
                          setDraftTarget(opt);
                          setOpenDropdown(null);
                        }}
                      >
                        <Text
                          style={{
                            fontSize: 13,
                            fontWeight: active ? '700' : '500',
                            color: active ? colors.primary : colors.textPrimary,
                          }}
                        >
                          {opt}
                        </Text>
                        {active ? (
                          <Ionicons
                            name="checkmark"
                            size={16}
                            color={colors.primary}
                          />
                        ) : null}
                      </TouchableOpacity>
                    );
                  })}
                </View>
              ) : null}

              <TouchableOpacity style={styles.saveBtn} onPress={handleSaveProdi}>
                <Text style={styles.saveBtnText}>Simpan Perubahan</Text>
              </TouchableOpacity>
            </ScrollView>
          </View>
        </KeyboardModalWrapper>
      </Modal>

      {/* Modal Catatan & Bukti Kriteria */}
      <Modal
        visible={Boolean(editingCriterion)}
        animationType="slide"
        transparent
        onRequestClose={() => setEditingCriterion(null)}
      >
        <KeyboardModalWrapper style={styles.modalBackdrop}>
          <View style={styles.modalSheet}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle} numberOfLines={1}>
                {editingCriterion?.criterion.code}:{' '}
                {editingCriterion?.criterion.title}
              </Text>
              <TouchableOpacity onPress={() => setEditingCriterion(null)}>
                <Ionicons name="close" size={22} color={colors.textSecondary} />
              </TouchableOpacity>
            </View>
            <ScrollView
              contentContainerStyle={styles.formGap}
              keyboardShouldPersistTaps="handled"
            >
              <Text style={styles.fieldLabel}>Catatan Monitoring</Text>
              <TextInput
                value={critCatatan}
                onChangeText={setCritCatatan}
                placeholder="Catatan capaian atau kekurangan kriteria ini..."
                placeholderTextColor={colors.textMuted}
                multiline
                style={[styles.input, styles.textArea]}
              />

              <Text style={styles.fieldLabel}>Dokumen Bukti (Opsional)</Text>
              <View style={styles.modeRow}>
                {(
                  [
                    { key: 'none', label: 'Tanpa Bukti' },
                    { key: 'file', label: 'Upload File' },
                    { key: 'drive', label: 'Link Drive' },
                  ] as const
                ).map((m) => {
                  const active = critSourceMode === m.key;
                  return (
                    <TouchableOpacity
                      key={m.key}
                      style={[styles.modeBtn, active && styles.modeBtnActive]}
                      onPress={() => setCritSourceMode(m.key)}
                    >
                      <Text
                        style={[
                          styles.modeBtnText,
                          active && styles.modeBtnTextActive,
                        ]}
                      >
                        {m.label}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              {critSourceMode === 'file' ? (
                <TouchableOpacity
                  style={styles.pickFileBtn}
                  onPress={handlePickCriterionFile}
                >
                  <Ionicons
                    name="document-attach-outline"
                    size={18}
                    color={colors.primary}
                  />
                  <Text style={styles.pickFileText} numberOfLines={1}>
                    {critPickedFile
                      ? critPickedFile.label
                      : 'Pilih Bukti (PDF / DOC / Gambar maks. 700 KB)'}
                  </Text>
                </TouchableOpacity>
              ) : null}

              {critSourceMode === 'drive' ? (
                <View style={{ gap: spacing.xs }}>
                  <TextInput
                    value={critDriveUrl}
                    onChangeText={setCritDriveUrl}
                    placeholder="URL Google Drive (https://drive.google.com/...)"
                    placeholderTextColor={colors.textMuted}
                    autoCapitalize="none"
                    keyboardType="url"
                    style={styles.input}
                  />
                  <TextInput
                    value={critDriveLabel}
                    onChangeText={setCritDriveLabel}
                    placeholder="Nama Dokumen Bukti (opsional)"
                    placeholderTextColor={colors.textMuted}
                    style={styles.input}
                  />
                </View>
              ) : null}

              <TouchableOpacity
                style={styles.saveBtn}
                onPress={handleSaveCriterion}
              >
                <Text style={styles.saveBtnText}>Simpan Detail Kriteria</Text>
              </TouchableOpacity>
            </ScrollView>
          </View>
        </KeyboardModalWrapper>
      </Modal>

      {/* Modal Tambah / Edit Temuan AMI */}
      <Modal
        visible={amiModalVisible}
        animationType="slide"
        transparent
        onRequestClose={() => setAmiModalVisible(false)}
      >
        <KeyboardModalWrapper style={styles.modalBackdrop}>
          <View style={styles.modalSheet}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>
                {editingAmiId ? 'Edit Temuan AMI' : 'Tambah Temuan AMI'}
              </Text>
              <TouchableOpacity onPress={() => setAmiModalVisible(false)}>
                <Ionicons name="close" size={22} color={colors.textSecondary} />
              </TouchableOpacity>
            </View>
            <ScrollView
              contentContainerStyle={styles.formGap}
              keyboardShouldPersistTaps="handled"
            >
              <Text style={styles.fieldLabel}>Program Studi</Text>
              <View style={styles.choiceRow}>
                {prodiList.map((p) => {
                  const active = amiProdiId === p.id;
                  return (
                    <TouchableOpacity
                      key={p.id}
                      style={[
                        styles.choiceBtn,
                        active && styles.choiceBtnActive,
                      ]}
                      onPress={() => setAmiProdiId(p.id)}
                    >
                      <Text
                        style={[
                          styles.choiceBtnText,
                          active && styles.choiceBtnTextActive,
                        ]}
                      >
                        {p.nama}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              <Text style={styles.fieldLabel}>Kategori Temuan</Text>
              <View style={styles.choiceRow}>
                {(['Mayor', 'Minor', 'Observasi'] as AmiKategori[]).map((k) => {
                  const active = amiKategori === k;
                  return (
                    <TouchableOpacity
                      key={k}
                      style={[
                        styles.choiceBtn,
                        active && styles.choiceBtnActive,
                      ]}
                      onPress={() => setAmiKategori(k)}
                    >
                      <Text
                        style={[
                          styles.choiceBtnText,
                          active && styles.choiceBtnTextActive,
                        ]}
                      >
                        {k}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              <Text style={styles.fieldLabel}>Deskripsi Temuan *</Text>
              <TextInput
                value={amiDeskripsi}
                onChangeText={setAmiDeskripsi}
                placeholder="Jelaskan temuan hasil Audit Mutu Internal..."
                placeholderTextColor={colors.textMuted}
                multiline
                style={[styles.input, styles.textArea]}
              />

              <Text style={styles.fieldLabel}>Rencana Tindak Lanjut (RTL)</Text>
              <TextInput
                value={amiRencana}
                onChangeText={setAmiRencana}
                placeholder="Langkah perbaikan yang harus dilakukan..."
                placeholderTextColor={colors.textMuted}
                multiline
                style={[styles.input, styles.textArea]}
              />

              <View style={{ flexDirection: 'row', gap: spacing.sm }}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.fieldLabel}>PIC</Text>
                  <TextInput
                    value={amiPic}
                    onChangeText={setAmiPic}
                    placeholder="Kaprodi / GKM"
                    placeholderTextColor={colors.textMuted}
                    style={styles.input}
                  />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.fieldLabel}>Tenggat</Text>
                  <TextInput
                    value={amiTenggat}
                    onChangeText={setAmiTenggat}
                    placeholder="mis. 30 Jun 2027"
                    placeholderTextColor={colors.textMuted}
                    style={styles.input}
                  />
                </View>
              </View>

              <Text style={styles.fieldLabel}>Status Tindak Lanjut</Text>
              <View style={styles.choiceRow}>
                {(['Open', 'Proses', 'Selesai'] as AmiStatus[]).map((st) => {
                  const active = amiStatus === st;
                  return (
                    <TouchableOpacity
                      key={st}
                      style={[
                        styles.choiceBtn,
                        active && styles.choiceBtnActive,
                      ]}
                      onPress={() => setAmiStatus(st)}
                    >
                      <Text
                        style={[
                          styles.choiceBtnText,
                          active && styles.choiceBtnTextActive,
                        ]}
                      >
                        {st}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              <TouchableOpacity style={styles.saveBtn} onPress={handleSaveAmi}>
                <Text style={styles.saveBtnText}>
                  {editingAmiId ? 'Simpan Perubahan' : 'Simpan Temuan AMI'}
                </Text>
              </TouchableOpacity>
            </ScrollView>
          </View>
        </KeyboardModalWrapper>
      </Modal>

      <AttachmentPreviewModal
        attachment={previewAttachment}
        onClose={() => setPreviewAttachment(null)}
      />
    </View>
  );
}

export function MonitoringProdiScreen(props: ModuleScreenProps) {
  return (
    <MonitoringProdiProvider>
      <MonitoringProdiContent {...props} />
    </MonitoringProdiProvider>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  backBtn: {
    width: 36,
    height: 36,
    borderRadius: 12,
    backgroundColor: colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: { fontSize: 18, fontWeight: '800', color: colors.primary },
  headerSubtitle: { fontSize: 11, color: colors.textSecondary },
  addBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: colors.primary,
    paddingHorizontal: spacing.md,
    paddingVertical: 8,
    borderRadius: radius.sm,
  },
  addBtnText: { fontSize: 12, fontWeight: '700', color: '#FFFFFF' },
  tabBar: {
    flexDirection: 'row',
    gap: spacing.sm,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  tabBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 9,
    borderRadius: radius.sm,
    backgroundColor: colors.background,
  },
  tabBtnActive: { backgroundColor: colors.primary },
  tabText: { fontSize: 12, fontWeight: '700', color: colors.textSecondary },
  tabTextActive: { color: '#FFFFFF' },
  content: { padding: spacing.lg, gap: spacing.md, paddingBottom: 36 },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    backgroundColor: colors.dangerBg,
    padding: spacing.sm,
    borderRadius: radius.sm,
  },
  errorBannerText: { fontSize: 12, color: colors.danger, flex: 1 },
  loadingWrap: { alignItems: 'center', paddingVertical: 40, gap: spacing.sm },
  loadingText: { fontSize: 13, color: colors.textSecondary },
  statsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  statCard: {
    flex: 1,
    minWidth: '45%',
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    padding: spacing.md,
    borderLeftWidth: 4,
    borderWidth: 1,
    borderColor: colors.border,
  },
  statValue: { fontSize: 22, fontWeight: '800', color: colors.primary },
  statLabel: { fontSize: 11, color: colors.textSecondary, marginTop: 2 },
  listCol: { gap: spacing.md },
  webGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.md },
  prodiCard: { gap: spacing.sm },
  prodiTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: spacing.xs,
  },
  badgeGroup: { flexDirection: 'row', alignItems: 'center', gap: 6, flexWrap: 'wrap' },
  lamBadge: {
    backgroundColor: colors.primaryLight,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  lamBadgeText: { fontSize: 10, fontWeight: '800', color: colors.primary },
  prodiName: { fontSize: 16, fontWeight: '800', color: colors.textPrimary },
  prodiMetaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 6,
  },
  prodiMetaText: { fontSize: 12, color: colors.textSecondary },
  progressHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  progressLabel: { fontSize: 11, fontWeight: '600', color: colors.textSecondary },
  progressValue: { fontSize: 11, fontWeight: '800', color: colors.primary },
  progressTrack: {
    height: 8,
    borderRadius: radius.full,
    backgroundColor: colors.primaryLight,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: radius.full,
    backgroundColor: colors.success,
  },
  prodiActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginTop: 4,
  },
  openBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: colors.primary,
    paddingVertical: 9,
    borderRadius: radius.sm,
  },
  openBtnText: { fontSize: 12, fontWeight: '700', color: '#FFFFFF' },
  iconEditBtn: {
    width: 38,
    height: 38,
    borderRadius: radius.sm,
    backgroundColor: colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  prodiHero: {
    backgroundColor: colors.primary,
    borderRadius: radius.lg,
    padding: spacing.lg,
    gap: spacing.xs,
  },
  prodiHeroTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  lamPill: {
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: radius.full,
  },
  lamPillText: { fontSize: 11, fontWeight: '800', color: '#FFFFFF' },
  prodiHeroPct: { fontSize: 22, fontWeight: '800', color: '#FFFFFF' },
  prodiHeroTitle: { fontSize: 18, fontWeight: '800', color: '#FFFFFF' },
  prodiHeroSub: { fontSize: 12, color: '#CBD5E1' },
  progressTrackDark: {
    height: 8,
    borderRadius: radius.full,
    backgroundColor: 'rgba(255,255,255,0.2)',
    overflow: 'hidden',
    marginTop: 6,
  },
  progressFillDark: {
    height: '100%',
    borderRadius: radius.full,
    backgroundColor: colors.secondary,
  },
  prodiHeroMeta: { fontSize: 11, color: '#CBD5E1', marginTop: 2 },
  legendRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    backgroundColor: colors.surface,
    padding: spacing.sm,
    borderRadius: radius.sm,
    borderWidth: 1,
    borderColor: colors.border,
  },
  legendItem: { fontSize: 11, color: colors.textSecondary },
  legendBold: { fontWeight: '800', color: colors.primary },
  critCard: { gap: spacing.sm },
  critTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  critCodeBadge: {
    backgroundColor: colors.primary,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  critCodeText: { fontSize: 11, fontWeight: '800', color: '#FFFFFF' },
  critTitle: {
    flex: 1,
    fontSize: 13,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  critCountBadge: {
    backgroundColor: colors.primaryLight,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: radius.full,
  },
  critCountText: { fontSize: 11, fontWeight: '800', color: colors.primary },
  stageRow: { flexDirection: 'row', gap: 6 },
  stageBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
    paddingVertical: 8,
    borderRadius: radius.sm,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.background,
  },
  stageBtnDone: {
    backgroundColor: colors.success,
    borderColor: colors.success,
  },
  stageBtnText: {
    fontSize: 11,
    fontWeight: '800',
    color: colors.textSecondary,
  },
  critNote: {
    fontSize: 12,
    color: colors.textSecondary,
    backgroundColor: colors.background,
    padding: spacing.sm,
    borderRadius: radius.sm,
  },
  critActions: { flexDirection: 'row', gap: spacing.sm, flexWrap: 'wrap' },
  critActionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: colors.primaryLight,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: radius.sm,
  },
  critActionText: { fontSize: 12, fontWeight: '700', color: colors.primary },
  filterChip: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: radius.full,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  filterChipActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  filterChipText: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.textSecondary,
  },
  filterChipTextActive: { color: '#FFFFFF' },
  emptyCard: {
    alignItems: 'center',
    paddingVertical: spacing.xl,
    gap: spacing.xs,
  },
  emptyTitle: { fontSize: 15, fontWeight: '700', color: colors.textPrimary },
  emptySub: { fontSize: 12, color: colors.textSecondary, textAlign: 'center' },
  amiCard: { gap: spacing.xs },
  amiDesc: { fontSize: 14, fontWeight: '700', color: colors.textPrimary },
  rtlBox: {
    backgroundColor: colors.background,
    padding: spacing.sm,
    borderRadius: radius.sm,
    gap: 2,
  },
  rtlLabel: { fontSize: 11, fontWeight: '700', color: colors.primary },
  rtlText: { fontSize: 12, color: colors.textSecondary },
  amiMeta: { fontSize: 11, color: colors.textMuted },
  amiActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: spacing.sm,
    marginTop: 4,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(8, 22, 51, 0.55)',
    justifyContent: 'flex-end',
  },
  modalSheet: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: radius.lg,
    borderTopRightRadius: radius.lg,
    padding: spacing.lg,
    maxHeight: '90%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.md,
    gap: spacing.sm,
  },
  modalTitle: {
    flex: 1,
    fontSize: 16,
    fontWeight: '800',
    color: colors.textPrimary,
  },
  formGap: { gap: spacing.xs, paddingBottom: 24 },
  fieldLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.textPrimary,
    marginTop: spacing.xs,
  },
  input: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: 10,
    fontSize: 14,
    color: colors.textPrimary,
    backgroundColor: colors.background,
  },
  textArea: { minHeight: 72, textAlignVertical: 'top' },
  modeRow: { flexDirection: 'row', gap: spacing.xs },
  modeBtn: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: radius.sm,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.background,
    alignItems: 'center',
  },
  modeBtnActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  modeBtnText: { fontSize: 11, fontWeight: '600', color: colors.textSecondary },
  modeBtnTextActive: { color: '#FFFFFF' },
  pickFileBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: colors.primary,
    backgroundColor: colors.primaryLight,
    borderRadius: radius.sm,
    paddingVertical: 12,
    paddingHorizontal: spacing.md,
    marginTop: spacing.xs,
  },
  pickFileText: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.primary,
    flexShrink: 1,
  },
  choiceRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs },
  choiceBtn: {
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: radius.sm,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.background,
  },
  choiceBtnActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  choiceBtnText: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.textSecondary,
  },
  choiceBtnTextActive: { color: '#FFFFFF' },
  saveBtn: {
    backgroundColor: colors.primary,
    paddingVertical: 13,
    borderRadius: radius.sm,
    alignItems: 'center',
    marginTop: spacing.md,
  },
  saveBtnText: { fontSize: 14, fontWeight: '700', color: '#FFFFFF' },
});
