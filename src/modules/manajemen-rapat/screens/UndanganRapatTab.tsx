import React, { useEffect, useMemo, useState } from 'react';
import {
  Alert,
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
import { AttachmentPreviewModal } from '../../../core/components/AttachmentPreviewModal';
import { Card } from '../../../core/components/Card';
import {
  DatePickerField,
  TimeRangePickerField,
} from '../../../core/components/DateTimePickerField';
import { KeyboardModalWrapper } from '../../../core/components/KeyboardModalWrapper';
import { PaginationBar } from '../../../core/components/PaginationBar';
import { StatusBadge, type BadgeTone } from '../../../core/components/StatusBadge';
import { useConfirm } from '../../../core/confirmStore';
import { colors, radius, spacing } from '../../../core/theme';
import { useToast } from '../../../core/toastStore';
import { useResponsive } from '../../../core/useResponsive';
import { BeritaAcaraModal } from '../components/BeritaAcaraModal';
import { useManajemenRapat } from '../store';
import type {
  AttachmentSource,
  InvitationAttachment,
  MeetingInvitation,
  MeetingStatus,
} from '../types';

const statusTone: Record<MeetingStatus, BadgeTone> = {
  Terjadwal: 'info',
  Berlangsung: 'warning',
  Selesai: 'success',
  Dibatalkan: 'danger',
};

const filterOptions: Array<'Semua' | MeetingStatus> = [
  'Semua',
  'Terjadwal',
  'Berlangsung',
  'Selesai',
  'Dibatalkan',
];

const statusChoices: MeetingStatus[] = [
  'Terjadwal',
  'Berlangsung',
  'Selesai',
  'Dibatalkan',
];

export function UndanganRapatTab() {
  const { confirm } = useConfirm();
  const { showToast } = useToast();
  const { isWebDesktop, isWebTwoCol } = useResponsive();
  const {
    invitations,
    attendance,
    photos,
    minutes,
    addInvitation,
    updateInvitation,
    deleteInvitation,
    updateInvitationStatus,
  } = useManajemenRapat();

  const [filter, setFilter] = useState<'Semua' | MeetingStatus>('Semua');
  const [searchQuery, setSearchQuery] = useState('');
  const [detailItem, setDetailItem] = useState<MeetingInvitation | null>(null);
  const [previewAttachment, setPreviewAttachment] =
    useState<InvitationAttachment | null>(null);
  const [beritaAcaraItem, setBeritaAcaraItem] =
    useState<MeetingInvitation | null>(null);

  // Modal Create / Edit state
  const [modalVisible, setModalVisible] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);

  const [judul, setJudul] = useState('');
  const [nomorSurat, setNomorSurat] = useState('');
  const [tanggal, setTanggal] = useState('');
  const [waktu, setWaktu] = useState('');
  const [lokasi, setLokasi] = useState('');
  const [pimpinanRapat, setPimpinanRapat] = useState('');
  const [agenda, setAgenda] = useState('');
  const [jumlahUndangan, setJumlahUndangan] = useState('10');
  const [status, setStatus] = useState<MeetingStatus>('Terjadwal');

  const [attachMode, setAttachMode] = useState<'none' | AttachmentSource>('none');
  const [pickedFile, setPickedFile] = useState<InvitationAttachment | null>(null);
  const [driveUrl, setDriveUrl] = useState('');
  const [driveLabel, setDriveLabel] = useState('');

  const [page, setPage] = useState(1);
  const PAGE_SIZE = 5;

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return invitations.filter((item) => {
      const matchStatus = filter === 'Semua' || item.status === filter;
      const matchQuery =
        !q ||
        item.judul.toLowerCase().includes(q) ||
        item.nomorSurat.toLowerCase().includes(q) ||
        item.pimpinanRapat.toLowerCase().includes(q);
      return matchStatus && matchQuery;
    });
  }, [invitations, filter, searchQuery]);

  useEffect(() => {
    setPage(1);
  }, [filter, searchQuery]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const paginatedInvitations = useMemo(() => {
    const start = (safePage - 1) * PAGE_SIZE;
    return filtered.slice(start, start + PAGE_SIZE);
  }, [filtered, safePage]);

  const resetForm = () => {
    setEditingId(null);
    setJudul('');
    setNomorSurat('');
    setTanggal('');
    setWaktu('');
    setLokasi('');
    setPimpinanRapat('');
    setAgenda('');
    setJumlahUndangan('10');
    setStatus('Terjadwal');
    setAttachMode('none');
    setPickedFile(null);
    setDriveUrl('');
    setDriveLabel('');
  };

  const openCreateModal = () => {
    resetForm();
    setModalVisible(true);
  };

  const openEditModal = (item: MeetingInvitation) => {
    setEditingId(item.id);
    setJudul(item.judul);
    setNomorSurat(item.nomorSurat);
    setTanggal(item.tanggal);
    setWaktu(item.waktu);
    setLokasi(item.lokasi);
    setPimpinanRapat(item.pimpinanRapat);
    setAgenda(item.agenda);
    setJumlahUndangan(String(item.jumlahUndangan));
    setStatus(item.status);

    if (item.lampiran?.source === 'file') {
      setAttachMode('file');
      setPickedFile(item.lampiran);
      setDriveUrl('');
      setDriveLabel('');
    } else if (item.lampiran?.source === 'drive') {
      setAttachMode('drive');
      setDriveUrl(item.lampiran.uriOrUrl);
      setDriveLabel(item.lampiran.label);
      setPickedFile(null);
    } else {
      setAttachMode('none');
      setPickedFile(null);
      setDriveUrl('');
      setDriveLabel('');
    }

    setModalVisible(true);
  };

  const readAssetAsDataUri = async (
    uri: string,
    mimeType: string
  ): Promise<string> => {
    if (uri.startsWith('data:')) {
      return uri;
    }

    if (Platform.OS === 'web') {
      const response = await fetch(uri);
      const blob = await response.blob();
      return await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onloadend = () => {
          if (typeof reader.result === 'string') {
            resolve(reader.result);
          } else {
            reject(new Error('Gagal membaca file'));
          }
        };
        reader.onerror = () => reject(new Error('Gagal membaca file'));
        reader.readAsDataURL(blob);
      });
    }

    const base64 = await FileSystem.readAsStringAsync(uri, {
      encoding: FileSystem.EncodingType.Base64,
    });
    return `data:${mimeType};base64,${base64}`;
  };

  const pickSoftfile = async (
    onPicked: (att: InvitationAttachment) => void
  ) => {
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
        const maxBytes = 700 * 1024;
        if (asset.size && asset.size > maxBytes) {
          showToast(
            'Ukuran file maksimal 700 KB untuk upload langsung. Gunakan opsi URL Google Drive untuk file besar.',
            'error'
          );
          return;
        }

        const mime = asset.mimeType || 'application/octet-stream';
        const dataUri = await readAssetAsDataUri(asset.uri, mime);
        if (dataUri.length > 950000) {
          showToast(
            'Ukuran file terlalu besar untuk disinkronkan. Gunakan opsi URL Google Drive.',
            'error'
          );
          return;
        }

        onPicked({
          source: 'file',
          label: asset.name,
          uriOrUrl: dataUri,
          mimeType: mime,
        });
        showToast('Softfile berhasil dipilih dan siap disimpan.', 'success');
      }
    } catch {
      showToast('Tidak dapat memproses file dari perangkat.', 'error');
    }
  };

  const buildDriveAttachment = (
    url: string,
    label: string
  ): InvitationAttachment | undefined => {
    const trimmed = url.trim();
    if (!trimmed) return undefined;
    if (!/^https?:\/\//i.test(trimmed)) {
      Alert.alert(
        'URL Tidak Valid',
        'Masukkan tautan lengkap yang diawali http:// atau https://'
      );
      return undefined;
    }
    return {
      source: 'drive',
      label: label.trim() || 'Dokumen Undangan (Google Drive)',
      uriOrUrl: trimmed,
    };
  };

  const handleOpenAttachment = async (att: InvitationAttachment) => {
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

  const handleSave = () => {
    if (!judul.trim()) {
      Alert.alert('Validasi', 'Judul rapat / surat undangan wajib diisi.');
      return;
    }

    let lampiran: InvitationAttachment | undefined;
    if (attachMode === 'file' && pickedFile) {
      lampiran = pickedFile;
    } else if (attachMode === 'drive' && driveUrl.trim()) {
      lampiran = buildDriveAttachment(driveUrl, driveLabel);
      if (!lampiran) return;
    }

    const parsedCount = parseInt(jumlahUndangan, 10);
    const payload = {
      nomorSurat: nomorSurat.trim() || '045/UN.FK/UND/XII/2026',
      judul: judul.trim(),
      tanggal: tanggal.trim() || '28 Des 2026',
      waktu: waktu.trim() || '09:00 - 11:00 WIB',
      lokasi: lokasi.trim() || 'Ruang Sidang Dekanat',
      pimpinanRapat: pimpinanRapat.trim() || 'Dekan Fakultas',
      agenda: agenda.trim() || 'Pembahasan agenda kinerja fakultas.',
      status,
      jumlahUndangan: Number.isNaN(parsedCount) ? 10 : parsedCount,
      lampiran,
    };

    if (editingId) {
      updateInvitation(editingId, payload);
      showToast('Undangan rapat berhasil diperbarui.', 'success');
    } else {
      addInvitation(payload);
      showToast('Undangan rapat berhasil ditambahkan.', 'success');
    }

    resetForm();
    setModalVisible(false);
  };

  const confirmDelete = (item: MeetingInvitation) => {
    confirm({
      title: 'Hapus Undangan Rapat?',
      message: `Surat "${item.judul}" (${item.nomorSurat}) beserta data terkait akan dihapus permanen.`,
      confirmLabel: 'Ya, Hapus',
      cancelLabel: 'Batal',
      tone: 'danger',
      icon: 'trash-outline',
      onConfirm: () => {
        deleteInvitation(item.id);
        showToast('Undangan rapat berhasil dihapus.', 'info');
      },
    });
  };

  return (
    <View style={styles.root}>
      <ScrollView contentContainerStyle={styles.content}>
        {/* Search Bar */}
        <View style={styles.searchWrap}>
          <Ionicons name="search-outline" size={17} color={colors.textMuted} />
          <TextInput
            placeholder="Cari nomor surat, judul, atau pimpinan..."
            placeholderTextColor={colors.textMuted}
            value={searchQuery}
            onChangeText={setSearchQuery}
            style={styles.searchInput}
          />
          {searchQuery ? (
            <TouchableOpacity onPress={() => setSearchQuery('')}>
              <Ionicons
                name="close-circle"
                size={17}
                color={colors.textMuted}
              />
            </TouchableOpacity>
          ) : null}
        </View>

        <View style={styles.topRow}>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.filterRow}
          >
            {filterOptions.map((opt) => {
              const active = filter === opt;
              return (
                <TouchableOpacity
                  key={opt}
                  onPress={() => setFilter(opt)}
                  style={[styles.filterChip, active && styles.filterChipActive]}
                >
                  <Text
                    style={[
                      styles.filterText,
                      active && styles.filterTextActive,
                    ]}
                  >
                    {opt}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>

          <TouchableOpacity style={styles.addBtn} onPress={openCreateModal}>
            <Ionicons name="add" size={18} color="#fff" />
            <Text style={styles.addBtnText}>Buat</Text>
          </TouchableOpacity>
        </View>

        {filtered.length === 0 ? (
          <Card style={styles.emptyCard}>
            <Ionicons
              name="document-text-outline"
              size={34}
              color={colors.textMuted}
            />
            <Text style={styles.emptyTitle}>Tidak ada surat undangan</Text>
            <Text style={styles.emptySubtitle}>
              Ketuk tombol "+ Buat" untuk menambahkan undangan rapat baru.
            </Text>
          </Card>
        ) : (
          <View
            style={
              isWebDesktop
                ? { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.md }
                : { gap: spacing.md }
            }
          >
            {paginatedInvitations.map((item) => (
              <Card
                key={item.id}
                style={
                  isWebDesktop
                    ? {
                        ...styles.card,
                        width: isWebTwoCol ? '48.5%' : '100%',
                        flexGrow: 1,
                      }
                    : styles.card
                }
              >
              <TouchableOpacity
                activeOpacity={0.75}
                onPress={() => setDetailItem(item)}
                style={{ gap: spacing.xs }}
              >
                <View style={styles.cardHeader}>
                  <Text style={styles.nomorSurat}>{item.nomorSurat}</Text>
                  <StatusBadge label={item.status} tone={statusTone[item.status]} />
                </View>
                <Text style={styles.judul}>{item.judul}</Text>
                <Text style={styles.agenda}>{item.agenda}</Text>

                <View style={styles.metaList}>
                  <View style={styles.metaRow}>
                    <Ionicons
                      name="calendar-outline"
                      size={15}
                      color={colors.textSecondary}
                    />
                    <Text style={styles.metaText}>
                      {item.tanggal} • {item.waktu}
                    </Text>
                  </View>
                  <View style={styles.metaRow}>
                    <Ionicons
                      name="location-outline"
                      size={15}
                      color={colors.textSecondary}
                    />
                    <Text style={styles.metaText}>{item.lokasi}</Text>
                  </View>
                  <View style={styles.metaRow}>
                    <Ionicons
                      name="person-outline"
                      size={15}
                      color={colors.textSecondary}
                    />
                    <Text style={styles.metaText}>{item.pimpinanRapat}</Text>
                  </View>
                </View>
              </TouchableOpacity>

              {item.lampiran ? (
                <TouchableOpacity
                  style={styles.attachmentBox}
                  onPress={() => handleOpenAttachment(item.lampiran!)}
                >
                  <Ionicons
                    name={
                      item.lampiran.source === 'drive'
                        ? 'cloud-outline'
                        : 'document-attach-outline'
                    }
                    size={18}
                    color={colors.primary}
                  />
                  <View style={{ flex: 1 }}>
                    <Text style={styles.attachmentLabel} numberOfLines={1}>
                      {item.lampiran.label}
                    </Text>
                    <Text style={styles.attachmentSub} numberOfLines={1}>
                      {item.lampiran.source === 'drive'
                        ? 'Tautan Google Drive • Ketuk untuk buka'
                        : 'Softfile Terlampir • Ketuk untuk detail'}
                    </Text>
                  </View>
                  <Ionicons
                    name="open-outline"
                    size={16}
                    color={colors.primaryMuted}
                  />
                </TouchableOpacity>
              ) : null}

              <View style={styles.cardFooter}>
                <Text style={styles.invitedCount}>
                  {item.jumlahUndangan} peserta diundang
                </Text>
                <View style={styles.actionRow}>
                  <TouchableOpacity
                    style={styles.ghostBtn}
                    onPress={() => setDetailItem(item)}
                  >
                    <Ionicons
                      name="eye-outline"
                      size={14}
                      color={colors.primary}
                    />
                    <Text style={styles.ghostBtnText}>Detail</Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={styles.ghostBtn}
                    onPress={() => openEditModal(item)}
                  >
                    <Ionicons
                      name="create-outline"
                      size={14}
                      color={colors.primary}
                    />
                    <Text style={styles.ghostBtnText}>Edit</Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={styles.deleteBtn}
                    onPress={() => confirmDelete(item)}
                  >
                    <Ionicons
                      name="trash-outline"
                      size={14}
                      color={colors.danger}
                    />
                    <Text style={styles.deleteBtnText}>Hapus</Text>
                  </TouchableOpacity>

                  {item.status === 'Terjadwal' && (
                    <TouchableOpacity
                      style={styles.secondaryBtn}
                      onPress={() =>
                        updateInvitationStatus(item.id, 'Berlangsung')
                      }
                    >
                      <Text style={styles.secondaryBtnText}>Mulai</Text>
                    </TouchableOpacity>
                  )}
                  {item.status === 'Berlangsung' && (
                    <TouchableOpacity
                      style={styles.primarySmallBtn}
                      onPress={() => updateInvitationStatus(item.id, 'Selesai')}
                    >
                      <Text style={styles.primarySmallBtnText}>Selesai</Text>
                    </TouchableOpacity>
                  )}
                </View>
              </View>
            </Card>
          ))}
          </View>
        )}
        {filtered.length > 0 ? (
          <PaginationBar
            currentPage={safePage}
            totalItems={filtered.length}
            pageSize={PAGE_SIZE}
            onPageChange={setPage}
          />
        ) : null}
      </ScrollView>

      {/* Modal Create / Edit Undangan Rapat */}
      <Modal visible={modalVisible} animationType="slide" transparent>
        <KeyboardModalWrapper style={styles.modalBackdrop}>
          <View style={styles.modalSheet}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>
                {editingId ? 'Edit Undangan Rapat' : 'Buat Undangan Rapat'}
              </Text>
              <TouchableOpacity
                onPress={() => {
                  setModalVisible(false);
                  resetForm();
                }}
              >
                <Ionicons name="close" size={22} color={colors.textSecondary} />
              </TouchableOpacity>
            </View>

            <ScrollView
              contentContainerStyle={styles.formGap}
              keyboardShouldPersistTaps="handled"
            >
              <TextInput
                placeholder="Judul Rapat *"
                placeholderTextColor={colors.textMuted}
                value={judul}
                onChangeText={setJudul}
                style={styles.input}
              />
              <TextInput
                placeholder="Nomor Surat"
                placeholderTextColor={colors.textMuted}
                value={nomorSurat}
                onChangeText={setNomorSurat}
                style={styles.input}
              />
              <View style={styles.rowInputs}>
                <DatePickerField
                  value={tanggal}
                  placeholder="Pilih Tanggal"
                  onChange={setTanggal}
                />
                <TimeRangePickerField
                  value={waktu}
                  placeholder="Pilih Waktu"
                  onChange={setWaktu}
                />
              </View>
              <TextInput
                placeholder="Lokasi / Link Meeting"
                placeholderTextColor={colors.textMuted}
                value={lokasi}
                onChangeText={setLokasi}
                style={styles.input}
              />
              <View style={styles.rowInputs}>
                <TextInput
                  placeholder="Pimpinan Rapat"
                  placeholderTextColor={colors.textMuted}
                  value={pimpinanRapat}
                  onChangeText={setPimpinanRapat}
                  style={[styles.input, { flex: 2 }]}
                />
                <TextInput
                  placeholder="Jml Peserta"
                  placeholderTextColor={colors.textMuted}
                  value={jumlahUndangan}
                  onChangeText={setJumlahUndangan}
                  keyboardType="numeric"
                  style={[styles.input, { flex: 1 }]}
                />
              </View>
              <TextInput
                placeholder="Agenda Singkat"
                placeholderTextColor={colors.textMuted}
                value={agenda}
                onChangeText={setAgenda}
                multiline
                numberOfLines={3}
                style={[styles.input, styles.textArea]}
              />

              <Text style={styles.attachSectionTitle}>Status Rapat</Text>
              <View style={styles.statusChoiceRow}>
                {statusChoices.map((st) => {
                  const active = status === st;
                  return (
                    <TouchableOpacity
                      key={st}
                      style={[
                        styles.statusChoiceBtn,
                        active && styles.modeBtnActive,
                      ]}
                      onPress={() => setStatus(st)}
                    >
                      <Text
                        style={[
                          styles.modeBtnText,
                          active && styles.modeBtnTextActive,
                        ]}
                      >
                        {st}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              <Text style={styles.attachSectionTitle}>
                Dokumen Undangan (Opsional)
              </Text>
              <View style={styles.modeRow}>
                {(
                  [
                    { key: 'none', label: 'Tanpa File' },
                    { key: 'file', label: 'Upload Softfile' },
                    { key: 'drive', label: 'URL Google Drive' },
                  ] as const
                ).map((m) => {
                  const active = attachMode === m.key;
                  return (
                    <TouchableOpacity
                      key={m.key}
                      style={[styles.modeBtn, active && styles.modeBtnActive]}
                      onPress={() => setAttachMode(m.key)}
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

              {attachMode === 'file' ? (
                <View style={styles.attachInputBox}>
                  <TouchableOpacity
                    style={styles.pickFileBtn}
                    onPress={() => pickSoftfile(setPickedFile)}
                  >
                    <Ionicons
                      name="document-attach-outline"
                      size={18}
                      color={colors.primary}
                    />
                    <Text style={styles.pickFileText}>
                      {pickedFile
                        ? pickedFile.label
                        : 'Pilih Softfile (PDF / DOC / Gambar)'}
                    </Text>
                  </TouchableOpacity>
                </View>
              ) : null}

              {attachMode === 'drive' ? (
                <View style={styles.attachInputBox}>
                  <TextInput
                    placeholder="URL Google Drive (https://drive.google.com/...)"
                    placeholderTextColor={colors.textMuted}
                    value={driveUrl}
                    onChangeText={setDriveUrl}
                    autoCapitalize="none"
                    keyboardType="url"
                    style={styles.input}
                  />
                  <TextInput
                    placeholder="Nama Dokumen (opsional)"
                    placeholderTextColor={colors.textMuted}
                    value={driveLabel}
                    onChangeText={setDriveLabel}
                    style={styles.input}
                  />
                </View>
              ) : null}

              <TouchableOpacity style={styles.submitBtn} onPress={handleSave}>
                <Text style={styles.submitBtnText}>
                  {editingId ? 'Simpan Perubahan' : 'Simpan Undangan'}
                </Text>
              </TouchableOpacity>
            </ScrollView>
          </View>
        </KeyboardModalWrapper>
      </Modal>

      {/* Modal Detail Rapat Lengkap (Undangan + Daftar Hadir + Foto + Notulensi) */}
      <Modal
        visible={Boolean(detailItem)}
        animationType="slide"
        transparent
        onRequestClose={() => setDetailItem(null)}
      >
        <View style={styles.modalBackdrop}>
          <View style={[styles.modalSheet, { maxHeight: '92%' }]}>
            <View style={styles.modalHeader}>
              <View style={{ flex: 1, paddingRight: 8 }}>
                <Text style={styles.modalTitle} numberOfLines={2}>
                  {detailItem?.judul}
                </Text>
                <Text style={styles.nomorSurat}>{detailItem?.nomorSurat}</Text>
              </View>
              <TouchableOpacity onPress={() => setDetailItem(null)}>
                <Ionicons name="close" size={24} color={colors.textSecondary} />
              </TouchableOpacity>
            </View>

            {detailItem ? (
              <ScrollView
                contentContainerStyle={{ gap: spacing.md, paddingBottom: 28 }}
                showsVerticalScrollIndicator={false}
              >
                <TouchableOpacity
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 8,
                    backgroundColor: colors.primary,
                    paddingVertical: 11,
                    borderRadius: radius.sm,
                  }}
                  onPress={() => {
                    const target = detailItem;
                    setDetailItem(null);
                    setBeritaAcaraItem(target);
                  }}
                  activeOpacity={0.85}
                >
                  <Ionicons name="print-outline" size={18} color="#FFFFFF" />
                  <Text
                    style={{
                      color: '#FFFFFF',
                      fontSize: 13,
                      fontWeight: '700',
                    }}
                  >
                    Cetak / PDF Berita Acara (Landscape)
                  </Text>
                </TouchableOpacity>

                {/* 1. Ringkasan Undangan */}
                <View style={styles.detailSection}>
                  <View style={styles.detailSectionHeader}>
                    <Ionicons name="mail-outline" size={16} color={colors.primary} />
                    <Text style={styles.detailSectionTitle}>Info Undangan</Text>
                    <StatusBadge
                      label={detailItem.status}
                      tone={statusTone[detailItem.status]}
                    />
                  </View>
                  <Text style={styles.detailText}>{detailItem.agenda}</Text>
                  <Text style={styles.detailMeta}>
                    Waktu: {detailItem.tanggal} • {detailItem.waktu}
                  </Text>
                  <Text style={styles.detailMeta}>
                    Lokasi: {detailItem.lokasi}
                  </Text>
                  <Text style={styles.detailMeta}>
                    Pimpinan: {detailItem.pimpinanRapat}
                  </Text>
                  {detailItem.lampiran ? (
                    <TouchableOpacity
                      style={styles.attachmentBox}
                      onPress={() => handleOpenAttachment(detailItem.lampiran!)}
                    >
                      <Ionicons
                        name={
                          detailItem.lampiran.source === 'drive'
                            ? 'cloud-outline'
                            : 'document-attach-outline'
                        }
                        size={17}
                        color={colors.primary}
                      />
                      <Text style={styles.attachmentLabel} numberOfLines={1}>
                        {detailItem.lampiran.label}
                      </Text>
                    </TouchableOpacity>
                  ) : null}
                </View>

                {/* 2. Daftar Hadir Rapat */}
                {(() => {
                  const list = attendance.filter(
                    (a) => a.meetingId === detailItem.id
                  );
                  const hadirCount = list.filter((a) => a.status === 'Hadir').length;
                  return (
                    <View style={styles.detailSection}>
                      <View style={styles.detailSectionHeader}>
                        <Ionicons
                          name="people-outline"
                          size={16}
                          color={colors.primary}
                        />
                        <Text style={styles.detailSectionTitle}>
                          Daftar Hadir ({hadirCount}/{list.length} Hadir)
                        </Text>
                      </View>
                      {list.length === 0 ? (
                        <Text style={styles.detailEmpty}>
                          Belum ada peserta tercatat pada rapat ini.
                        </Text>
                      ) : (
                        list.map((rec) => (
                          <View key={rec.id} style={styles.detailRowItem}>
                            <View style={{ flex: 1 }}>
                              <Text style={styles.detailItemTitle}>
                                {rec.nama}
                              </Text>
                              <Text style={styles.detailMeta}>
                                {rec.jabatan}
                                {rec.waktuCheckIn
                                  ? ` • Check-in ${rec.waktuCheckIn}`
                                  : ''}
                              </Text>
                            </View>
                            <StatusBadge
                              label={rec.status}
                              tone={
                                rec.status === 'Hadir'
                                  ? 'success'
                                  : rec.status === 'Izin'
                                    ? 'warning'
                                    : rec.status === 'Tidak Hadir'
                                      ? 'danger'
                                      : 'neutral'
                              }
                            />
                          </View>
                        ))
                      )}
                    </View>
                  );
                })()}

                {/* 3. Foto Kegiatan Rapat */}
                {(() => {
                  const meetingPhotos = photos.filter(
                    (p) => p.meetingId === detailItem.id
                  );
                  return (
                    <View style={styles.detailSection}>
                      <View style={styles.detailSectionHeader}>
                        <Ionicons
                          name="camera-outline"
                          size={16}
                          color={colors.primary}
                        />
                        <Text style={styles.detailSectionTitle}>
                          Foto Kegiatan ({meetingPhotos.length})
                        </Text>
                      </View>
                      {meetingPhotos.length === 0 ? (
                        <Text style={styles.detailEmpty}>
                          Belum ada foto kegiatan untuk rapat ini.
                        </Text>
                      ) : (
                        meetingPhotos.map((p) => (
                          <View key={p.id} style={styles.detailPhotoCard}>
                            <Image
                              source={{ uri: p.uri }}
                              style={styles.detailPhotoImg}
                              resizeMode="cover"
                            />
                            <Text style={styles.detailItemTitle}>
                              {p.caption}
                            </Text>
                            <Text style={styles.detailMeta}>
                              Oleh {p.uploadedBy} • {p.uploadedAt}
                            </Text>
                          </View>
                        ))
                      )}
                    </View>
                  );
                })()}

                {/* 4. Notulensi Rapat */}
                {(() => {
                  const note = minutes.find(
                    (m) => m.meetingId === detailItem.id
                  );
                  return (
                    <View style={styles.detailSection}>
                      <View style={styles.detailSectionHeader}>
                        <Ionicons
                          name="document-text-outline"
                          size={16}
                          color={colors.primary}
                        />
                        <Text style={styles.detailSectionTitle}>
                          Notulensi Rapat
                        </Text>
                      </View>
                      {!note ? (
                        <Text style={styles.detailEmpty}>
                          Notulensi rapat belum diisi.
                        </Text>
                      ) : (
                        <View style={{ gap: 8 }}>
                          <Text style={styles.detailMeta}>
                            Notulis: {note.notulis} • {note.updatedAt}
                          </Text>
                          <Text style={styles.detailText}>{note.ringkasan}</Text>

                          {note.tabelNotulensi && note.tabelNotulensi.length > 0 ? (
                            <View style={{ gap: 6, marginTop: 4 }}>
                              <Text style={styles.detailSubHeading}>
                                Tabel Agenda, Pembahasan, Tindak Lanjut & PIC:
                              </Text>
                              {note.tabelNotulensi.map((row, idx) => (
                                <View
                                  key={row.id}
                                  style={{
                                    backgroundColor: colors.surface,
                                    borderRadius: radius.sm,
                                    padding: spacing.sm,
                                    borderWidth: 1,
                                    borderColor: colors.border,
                                    gap: 3,
                                  }}
                                >
                                  <Text style={styles.detailItemTitle}>
                                    {idx + 1}. {row.agenda}
                                  </Text>
                                  <Text style={styles.detailText}>
                                    Pembahasan: {row.pembahasan}
                                  </Text>
                                  <Text style={styles.detailText}>
                                    Rencana Tindak Lanjut: {row.rencanaTindakLanjut}
                                  </Text>
                                  <Text style={styles.detailMeta}>
                                    PIC: {row.pic}
                                  </Text>
                                </View>
                              ))}
                            </View>
                          ) : null}

                          {note.keputusan.length > 0 ? (
                            <View style={{ gap: 4, marginTop: 4 }}>
                              <Text style={styles.detailSubHeading}>
                                Keputusan Rapat:
                              </Text>
                              {note.keputusan.map((k, idx) => (
                                <Text key={`${idx}-${k}`} style={styles.detailText}>
                                  {idx + 1}. {k}
                                </Text>
                              ))}
                            </View>
                          ) : null}

                          {note.tindakLanjut.length > 0 ? (
                            <View style={{ gap: 4, marginTop: 4 }}>
                              <Text style={styles.detailSubHeading}>
                                Tindak Lanjut:
                              </Text>
                              {note.tindakLanjut.map((act) => (
                                <View key={act.id} style={styles.detailRowItem}>
                                  <Ionicons
                                    name={
                                      act.selesai
                                        ? 'checkbox'
                                        : 'square-outline'
                                    }
                                    size={16}
                                    color={
                                      act.selesai
                                        ? colors.success
                                        : colors.textMuted
                                    }
                                  />
                                  <View style={{ flex: 1 }}>
                                    <Text style={styles.detailItemTitle}>
                                      {act.tugas}
                                    </Text>
                                    <Text style={styles.detailMeta}>
                                      PIC: {act.penanggungJawab} • {act.tenggat}
                                    </Text>
                                  </View>
                                </View>
                              ))}
                            </View>
                          ) : null}
                        </View>
                      )}
                    </View>
                  );
                })()}
              </ScrollView>
            ) : null}
          </View>
        </View>
      </Modal>

      <AttachmentPreviewModal
        attachment={previewAttachment}
        onClose={() => setPreviewAttachment(null)}
      />

      <BeritaAcaraModal
        visible={Boolean(beritaAcaraItem)}
        onClose={() => setBeritaAcaraItem(null)}
        invitation={beritaAcaraItem}
        minutes={
          beritaAcaraItem
            ? minutes.find((m) => m.meetingId === beritaAcaraItem.id)
            : undefined
        }
        attendance={
          beritaAcaraItem
            ? attendance.filter((a) => a.meetingId === beritaAcaraItem.id)
            : []
        }
        photos={
          beritaAcaraItem
            ? photos.filter((p) => p.meetingId === beritaAcaraItem.id)
            : []
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  content: { padding: spacing.lg, gap: spacing.md, paddingBottom: 32 },
  searchWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: colors.surface,
    borderRadius: radius.sm,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: spacing.md,
    paddingVertical: 9,
  },
  searchInput: {
    flex: 1,
    fontSize: 13,
    color: colors.textPrimary,
    paddingVertical: 0,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  filterRow: { gap: spacing.xs, paddingRight: spacing.sm },
  filterChip: {
    paddingHorizontal: spacing.md,
    paddingVertical: 6,
    borderRadius: radius.full,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  filterChipActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  filterText: { fontSize: 12, fontWeight: '600', color: colors.textSecondary },
  filterTextActive: { color: '#fff' },
  addBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: colors.primary,
    paddingHorizontal: spacing.md,
    paddingVertical: 8,
    borderRadius: radius.sm,
  },
  addBtnText: { color: '#fff', fontSize: 13, fontWeight: '600' },
  emptyCard: { alignItems: 'center', paddingVertical: spacing.xl, gap: 6 },
  emptyTitle: { fontSize: 14, fontWeight: '700', color: colors.textPrimary },
  emptySubtitle: {
    fontSize: 12,
    color: colors.textSecondary,
    textAlign: 'center',
  },
  card: { gap: spacing.sm },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  nomorSurat: { fontSize: 12, fontWeight: '600', color: colors.primaryMuted },
  judul: { fontSize: 16, fontWeight: '700', color: colors.textPrimary },
  agenda: { fontSize: 13, color: colors.textSecondary, lineHeight: 19 },
  metaList: { gap: 4, marginTop: 4 },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  metaText: { fontSize: 12, color: colors.textSecondary },
  attachmentBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    padding: spacing.sm,
    borderRadius: radius.sm,
    backgroundColor: colors.primaryLight,
    borderWidth: 1,
    borderColor: '#BFD7E0',
    marginTop: 2,
  },
  attachmentLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.primary,
  },
  attachmentSub: {
    fontSize: 11,
    color: colors.textSecondary,
    marginTop: 1,
  },
  cardFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: spacing.xs,
    marginTop: spacing.xs,
    paddingTop: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  invitedCount: { fontSize: 12, color: colors.textMuted },
  actionRow: { flexDirection: 'row', gap: spacing.xs, flexWrap: 'wrap' },
  ghostBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: spacing.sm,
    paddingVertical: 6,
    borderRadius: radius.sm,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.background,
  },
  ghostBtnText: { fontSize: 12, fontWeight: '600', color: colors.primary },
  deleteBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: spacing.sm,
    paddingVertical: 6,
    borderRadius: radius.sm,
    backgroundColor: colors.dangerBg,
  },
  deleteBtnText: { fontSize: 12, fontWeight: '600', color: colors.danger },
  secondaryBtn: {
    paddingHorizontal: spacing.md,
    paddingVertical: 6,
    borderRadius: radius.sm,
    backgroundColor: colors.primaryLight,
  },
  secondaryBtnText: { fontSize: 12, fontWeight: '600', color: colors.primary },
  primarySmallBtn: {
    paddingHorizontal: spacing.md,
    paddingVertical: 6,
    borderRadius: radius.sm,
    backgroundColor: colors.success,
  },
  primarySmallBtnText: { fontSize: 12, fontWeight: '600', color: '#fff' },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 43, 54, 0.5)',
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
  },
  modalTitle: { fontSize: 17, fontWeight: '700', color: colors.textPrimary },
  formGap: { gap: spacing.sm, paddingBottom: 24 },
  rowInputs: { flexDirection: 'row', gap: spacing.sm },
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
  textArea: { minHeight: 80, textAlignVertical: 'top' },
  attachSectionTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.textPrimary,
    marginTop: spacing.xs,
  },
  statusChoiceRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs },
  statusChoiceBtn: {
    paddingVertical: 7,
    paddingHorizontal: spacing.sm,
    borderRadius: radius.sm,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.background,
  },
  modeRow: { flexDirection: 'row', gap: spacing.xs },
  modeBtn: {
    flex: 1,
    paddingVertical: 8,
    paddingHorizontal: spacing.xs,
    borderRadius: radius.sm,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.background,
    alignItems: 'center',
  },
  modeBtnActive: {
    backgroundColor: colors.primaryLight,
    borderColor: colors.primary,
  },
  modeBtnText: { fontSize: 12, fontWeight: '600', color: colors.textSecondary },
  modeBtnTextActive: { color: colors.primary },
  attachInputBox: { gap: spacing.sm },
  pickFileBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: 12,
    borderRadius: radius.sm,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: colors.primaryMuted,
    backgroundColor: colors.primaryLight,
  },
  pickFileText: {
    flex: 1,
    fontSize: 13,
    fontWeight: '600',
    color: colors.primary,
  },
  submitBtn: {
    backgroundColor: colors.primary,
    paddingVertical: 12,
    borderRadius: radius.sm,
    alignItems: 'center',
    marginTop: spacing.sm,
  },
  submitBtnText: { color: '#fff', fontSize: 14, fontWeight: '700' },
  detailSection: {
    backgroundColor: colors.background,
    borderRadius: radius.md,
    padding: spacing.md,
    gap: 6,
    borderWidth: 1,
    borderColor: colors.border,
  },
  detailSectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 2,
  },
  detailSectionTitle: {
    flex: 1,
    fontSize: 14,
    fontWeight: '800',
    color: colors.primary,
  },
  detailText: {
    fontSize: 13,
    color: colors.textSecondary,
    lineHeight: 19,
  },
  detailMeta: {
    fontSize: 12,
    color: colors.textMuted,
  },
  detailEmpty: {
    fontSize: 12,
    color: colors.textMuted,
    fontStyle: 'italic',
  },
  detailRowItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingVertical: 6,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  detailItemTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  detailPhotoCard: {
    gap: 4,
    paddingTop: 6,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  detailPhotoImg: {
    width: '100%',
    height: 170,
    borderRadius: radius.sm,
    backgroundColor: colors.border,
  },
  detailSubHeading: {
    fontSize: 12,
    fontWeight: '800',
    color: colors.primary,
  },
});
