import React, { useState } from 'react';
import {
  ActivityIndicator,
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
import { useConfirm } from '../../core/confirmStore';
import type { ModuleScreenProps } from '../../core/moduleTypes';
import { colors, radius, spacing } from '../../core/theme';
import { useToast } from '../../core/toastStore';
import { useResponsive } from '../../core/useResponsive';
import { RenstraProvider, useRenstra } from './store';
import type {
  AttachmentSource,
  InvitationAttachment,
  RenstraDocument,
} from './types';

function formatDate(ts: number): string {
  if (!ts) return '-';
  try {
    return new Date(ts).toLocaleDateString('id-ID', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });
  } catch {
    return '-';
  }
}

async function readAssetAsDataUri(
  uri: string,
  mimeType: string
): Promise<string> {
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
}

function getDocIcon(att: InvitationAttachment): keyof typeof Ionicons.glyphMap {
  if (att.source === 'drive') return 'logo-google';
  if (
    att.mimeType?.startsWith('image/') ||
    att.uriOrUrl.startsWith('data:image/')
  ) {
    return 'image-outline';
  }
  return 'document-text-outline';
}

function RenstraFakultasContent({ onNavigateBack }: ModuleScreenProps) {
  const {
    documents,
    isLoading,
    syncError,
    addDocument,
    updateDocument,
    deleteDocument,
  } = useRenstra();
  const { confirm } = useConfirm();
  const { showToast } = useToast();
  const { isWebDesktop, isWebTwoCol } = useResponsive();

  const [previewAttachment, setPreviewAttachment] =
    useState<InvitationAttachment | null>(null);

  // Modal Upload / Edit
  const [modalVisible, setModalVisible] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const [judul, setJudul] = useState('');
  const [periode, setPeriode] = useState('2026–2030');
  const [keterangan, setKeterangan] = useState('');
  const [sourceMode, setSourceMode] = useState<AttachmentSource>('file');
  const [pickedFile, setPickedFile] = useState<InvitationAttachment | null>(null);
  const [driveUrl, setDriveUrl] = useState('');
  const [driveLabel, setDriveLabel] = useState('');

  const openCreateModal = () => {
    setEditingId(null);
    setJudul('');
    setPeriode('2026–2030');
    setKeterangan('');
    setSourceMode('file');
    setPickedFile(null);
    setDriveUrl('');
    setDriveLabel('');
    setModalVisible(true);
  };

  const openEditModal = (item: RenstraDocument) => {
    setEditingId(item.id);
    setJudul(item.judul);
    setPeriode(item.periode);
    setKeterangan(item.keterangan ?? '');
    if (item.lampiran.source === 'drive') {
      setSourceMode('drive');
      setDriveUrl(item.lampiran.uriOrUrl);
      setDriveLabel(item.lampiran.label);
      setPickedFile(null);
    } else {
      setSourceMode('file');
      setPickedFile(item.lampiran);
      setDriveUrl('');
      setDriveLabel('');
    }
    setModalVisible(true);
  };

  const handlePickFile = async () => {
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
            'Ukuran file maksimal 700 KB untuk upload langsung. Gunakan opsi URL Google Drive untuk file Renstra berukuran besar.',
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

        setPickedFile({
          source: 'file',
          label: asset.name,
          uriOrUrl: dataUri,
          mimeType: mime,
        });
        if (!judul.trim()) {
          setJudul(asset.name.replace(/\.[^/.]+$/, ''));
        }
        showToast('File Renstra berhasil dipilih.', 'success');
      }
    } catch {
      showToast('Tidak dapat membaca file dari perangkat.', 'error');
    }
  };

  const handleSave = async () => {
    if (!judul.trim()) {
      showToast('Judul dokumen Renstra wajib diisi.', 'error');
      return;
    }

    let lampiran: InvitationAttachment | null = null;
    if (sourceMode === 'file') {
      if (!pickedFile) {
        showToast('Silakan pilih file Renstra terlebih dahulu.', 'error');
        return;
      }
      lampiran = pickedFile;
    } else {
      const trimmed = driveUrl.trim();
      if (!trimmed || !/^https?:\/\//i.test(trimmed)) {
        showToast(
          'Masukkan tautan Google Drive yang valid (diawali https://).',
          'error'
        );
        return;
      }
      lampiran = {
        source: 'drive',
        label: driveLabel.trim() || judul.trim(),
        uriOrUrl: trimmed,
      };
    }

    setSaving(true);
    try {
      const payload = {
        judul: judul.trim(),
        periode: periode.trim(),
        keterangan: keterangan.trim() || undefined,
        lampiran,
      };

      if (editingId) {
        await updateDocument(editingId, payload);
        showToast('Dokumen Renstra berhasil diperbarui.', 'success');
      } else {
        await addDocument(payload);
        showToast('Dokumen Renstra berhasil diunggah.', 'success');
      }
      setModalVisible(false);
    } catch {
      showToast('Gagal menyimpan dokumen Renstra.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = (item: RenstraDocument) => {
    confirm({
      title: 'Hapus Dokumen Renstra?',
      message: `Dokumen "${item.judul}" akan dihapus permanen.`,
      confirmLabel: 'Ya, Hapus',
      cancelLabel: 'Batal',
      tone: 'danger',
      icon: 'trash-outline',
      onConfirm: async () => {
        try {
          await deleteDocument(item.id);
          showToast('Dokumen Renstra berhasil dihapus.', 'success');
        } catch {
          showToast('Gagal menghapus dokumen Renstra.', 'error');
        }
      },
    });
  };

  const handlePreview = async (att: InvitationAttachment) => {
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

  return (
    <View style={styles.root}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity
          onPress={onNavigateBack}
          style={styles.backBtn}
          accessibilityLabel="Kembali"
        >
          <Ionicons name="arrow-back" size={20} color={colors.primary} />
        </TouchableOpacity>
        <View style={{ flex: 1 }}>
          <Text style={styles.headerTitle}>Renstra Fakultas</Text>
          <Text style={styles.headerSubtitle}>
            Unggah & preview dokumen rencana strategis
          </Text>
        </View>
        <TouchableOpacity
          style={styles.addBtn}
          onPress={openCreateModal}
          activeOpacity={0.85}
        >
          <Ionicons name="cloud-upload-outline" size={16} color="#FFFFFF" />
          <Text style={styles.addBtnText}>Upload</Text>
        </TouchableOpacity>
      </View>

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

        {/* Info Banner */}
        <View style={styles.infoBanner}>
          <View style={styles.infoIconWrap}>
            <Ionicons name="compass-outline" size={22} color={colors.secondary} />
          </View>
          <View style={{ flex: 1, gap: 2 }}>
            <Text style={styles.infoTitle}>
              {documents.length} Dokumen Renstra Tersimpan
            </Text>
            <Text style={styles.infoSub}>
              Upload softfile PDF/DOC/Gambar (maks. 700 KB) agar bisa langsung
              di-preview di HP & Web, atau gunakan URL Google Drive untuk file
              berukuran besar.
            </Text>
          </View>
        </View>

        {isLoading ? (
          <View style={styles.loadingWrap}>
            <ActivityIndicator size="large" color={colors.primary} />
            <Text style={styles.loadingText}>Memuat dokumen Renstra...</Text>
          </View>
        ) : documents.length === 0 ? (
          <Card style={styles.emptyCard}>
            <View style={styles.emptyIconCircle}>
              <Ionicons
                name="document-text-outline"
                size={34}
                color={colors.primary}
              />
            </View>
            <Text style={styles.emptyTitle}>Belum Ada File Renstra</Text>
            <Text style={styles.emptySub}>
              Klik tombol Upload di kanan atas untuk mengunggah dokumen Renstra
              Fakultas.
            </Text>
            <TouchableOpacity
              style={styles.emptyBtn}
              onPress={openCreateModal}
              activeOpacity={0.85}
            >
              <Ionicons name="cloud-upload-outline" size={18} color="#FFFFFF" />
              <Text style={styles.emptyBtnText}>Upload File Renstra</Text>
            </TouchableOpacity>
          </Card>
        ) : (
          <View style={isWebDesktop ? styles.webGrid : styles.listCol}>
            {documents.map((item) => (
              <Card
                key={item.id}
                style={
                  isWebDesktop
                    ? {
                        ...styles.docCard,
                        width: isWebTwoCol ? '48.5%' : '100%',
                        flexGrow: 1,
                      }
                    : styles.docCard
                }
              >
                <View style={styles.docTopRow}>
                  <View style={styles.docIconWrap}>
                    <Ionicons
                      name={getDocIcon(item.lampiran)}
                      size={24}
                      color={colors.primary}
                    />
                  </View>
                  <View style={{ flex: 1, gap: 4 }}>
                    <Text style={styles.docTitle} numberOfLines={2}>
                      {item.judul}
                    </Text>
                    <View style={styles.badgeRow}>
                      {item.periode ? (
                        <View style={styles.periodeBadge}>
                          <Text style={styles.periodeText}>
                            Periode {item.periode}
                          </Text>
                        </View>
                      ) : null}
                      <View style={styles.sourceBadge}>
                        <Text style={styles.sourceText}>
                          {item.lampiran.source === 'drive'
                            ? 'Google Drive'
                            : 'Softfile'}
                        </Text>
                      </View>
                    </View>
                  </View>
                </View>

                <View style={styles.fileMetaBox}>
                  <Ionicons
                    name="attach-outline"
                    size={15}
                    color={colors.primaryMuted}
                  />
                  <Text style={styles.fileName} numberOfLines={1}>
                    {item.lampiran.label}
                  </Text>
                </View>

                {item.keterangan ? (
                  <Text style={styles.ketText}>{item.keterangan}</Text>
                ) : null}

                <Text style={styles.dateText}>
                  Diperbarui: {formatDate(item.updatedAt || item.createdAt)}
                </Text>

                <View style={styles.actionsRow}>
                  <TouchableOpacity
                    style={styles.previewBtn}
                    onPress={() => handlePreview(item.lampiran)}
                    activeOpacity={0.85}
                  >
                    <Ionicons name="eye-outline" size={16} color="#FFFFFF" />
                    <Text style={styles.previewBtnText}>Preview</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={styles.iconActionBtn}
                    onPress={() => openEditModal(item)}
                  >
                    <Ionicons
                      name="create-outline"
                      size={17}
                      color={colors.primary}
                    />
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[
                      styles.iconActionBtn,
                      { backgroundColor: colors.dangerBg },
                    ]}
                    onPress={() => handleDelete(item)}
                  >
                    <Ionicons
                      name="trash-outline"
                      size={17}
                      color={colors.danger}
                    />
                  </TouchableOpacity>
                </View>
              </Card>
            ))}
          </View>
        )}
      </ScrollView>

      {/* Modal Upload / Edit Renstra */}
      <Modal
        visible={modalVisible}
        animationType="slide"
        transparent
        onRequestClose={() => setModalVisible(false)}
      >
        <KeyboardModalWrapper style={styles.modalBackdrop}>
          <View
            style={[
              styles.modalSheet,
              Platform.OS === 'web' && {
                maxWidth: 520,
                alignSelf: 'center',
                width: '100%',
                borderRadius: radius.lg,
                marginVertical: 'auto',
              },
            ]}
          >
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>
                {editingId ? 'Edit Dokumen Renstra' : 'Upload File Renstra'}
              </Text>
              <TouchableOpacity onPress={() => setModalVisible(false)}>
                <Ionicons name="close" size={22} color={colors.textSecondary} />
              </TouchableOpacity>
            </View>

            <ScrollView
              contentContainerStyle={styles.formGap}
              keyboardShouldPersistTaps="handled"
            >
              <Text style={styles.fieldLabel}>Judul Dokumen *</Text>
              <TextInput
                value={judul}
                onChangeText={setJudul}
                placeholder="Contoh: Renstra Fakultas Teknologi & Bisnis"
                placeholderTextColor={colors.textMuted}
                style={styles.input}
              />

              <Text style={styles.fieldLabel}>Periode</Text>
              <TextInput
                value={periode}
                onChangeText={setPeriode}
                placeholder="Contoh: 2026–2030"
                placeholderTextColor={colors.textMuted}
                style={styles.input}
              />

              <Text style={styles.fieldLabel}>Keterangan (Opsional)</Text>
              <TextInput
                value={keterangan}
                onChangeText={setKeterangan}
                placeholder="Catatan singkat tentang dokumen Renstra"
                placeholderTextColor={colors.textMuted}
                style={[styles.input, styles.textArea]}
                multiline
              />

              <Text style={styles.fieldLabel}>Sumber File</Text>
              <View style={styles.modeRow}>
                {(
                  [
                    { key: 'file', label: 'Upload Softfile' },
                    { key: 'drive', label: 'URL Google Drive' },
                  ] as const
                ).map((m) => {
                  const active = sourceMode === m.key;
                  return (
                    <TouchableOpacity
                      key={m.key}
                      style={[styles.modeBtn, active && styles.modeBtnActive]}
                      onPress={() => setSourceMode(m.key)}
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

              {sourceMode === 'file' ? (
                <TouchableOpacity
                  style={styles.pickFileBtn}
                  onPress={handlePickFile}
                  activeOpacity={0.85}
                >
                  <Ionicons
                    name="document-attach-outline"
                    size={20}
                    color={colors.primary}
                  />
                  <Text style={styles.pickFileText} numberOfLines={1}>
                    {pickedFile
                      ? pickedFile.label
                      : 'Pilih File Renstra (PDF / DOC / Gambar)'}
                  </Text>
                </TouchableOpacity>
              ) : (
                <View style={{ gap: spacing.xs }}>
                  <TextInput
                    value={driveUrl}
                    onChangeText={setDriveUrl}
                    placeholder="URL Google Drive (https://drive.google.com/...)"
                    placeholderTextColor={colors.textMuted}
                    autoCapitalize="none"
                    keyboardType="url"
                    style={styles.input}
                  />
                  <TextInput
                    value={driveLabel}
                    onChangeText={setDriveLabel}
                    placeholder="Label Dokumen (opsional)"
                    placeholderTextColor={colors.textMuted}
                    style={styles.input}
                  />
                </View>
              )}

              <TouchableOpacity
                style={styles.saveBtn}
                onPress={handleSave}
                disabled={saving}
                activeOpacity={0.85}
              >
                {saving ? (
                  <ActivityIndicator size="small" color="#FFFFFF" />
                ) : (
                  <Ionicons
                    name="checkmark-circle-outline"
                    size={18}
                    color="#FFFFFF"
                  />
                )}
                <Text style={styles.saveBtnText}>
                  {saving
                    ? 'Menyimpan...'
                    : editingId
                      ? 'Simpan Perubahan'
                      : 'Simpan Dokumen Renstra'}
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

export function RenstraFakultasScreen(props: ModuleScreenProps) {
  return (
    <RenstraProvider>
      <RenstraFakultasContent {...props} />
    </RenstraProvider>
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
    gap: 5,
    backgroundColor: colors.primary,
    paddingHorizontal: spacing.md,
    paddingVertical: 8,
    borderRadius: radius.sm,
  },
  addBtnText: { fontSize: 12, fontWeight: '700', color: '#FFFFFF' },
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
  infoBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    backgroundColor: colors.primary,
    borderRadius: radius.md,
    padding: spacing.md,
  },
  infoIconWrap: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: 'rgba(255,255,255,0.12)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  infoTitle: { fontSize: 14, fontWeight: '800', color: '#FFFFFF' },
  infoSub: { fontSize: 11, color: '#CBD5E1', lineHeight: 16 },
  loadingWrap: { alignItems: 'center', paddingVertical: 40, gap: spacing.sm },
  loadingText: { fontSize: 13, color: colors.textSecondary },
  emptyCard: {
    alignItems: 'center',
    paddingVertical: spacing.xl,
    gap: spacing.sm,
  },
  emptyIconCircle: {
    width: 68,
    height: 68,
    borderRadius: 34,
    backgroundColor: colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyTitle: { fontSize: 16, fontWeight: '800', color: colors.textPrimary },
  emptySub: {
    fontSize: 12,
    color: colors.textSecondary,
    textAlign: 'center',
    paddingHorizontal: spacing.md,
  },
  emptyBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    backgroundColor: colors.primary,
    paddingHorizontal: spacing.lg,
    paddingVertical: 11,
    borderRadius: radius.sm,
    marginTop: spacing.xs,
  },
  emptyBtnText: { fontSize: 13, fontWeight: '700', color: '#FFFFFF' },
  listCol: { gap: spacing.md },
  webGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.md },
  docCard: { gap: spacing.sm },
  docTopRow: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.sm },
  docIconWrap: {
    width: 46,
    height: 46,
    borderRadius: 14,
    backgroundColor: colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  docTitle: { fontSize: 15, fontWeight: '700', color: colors.textPrimary },
  badgeRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  periodeBadge: {
    backgroundColor: colors.secondaryLight,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
  },
  periodeText: { fontSize: 10, fontWeight: '700', color: colors.secondary },
  sourceBadge: {
    backgroundColor: colors.primaryLight,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
  },
  sourceText: { fontSize: 10, fontWeight: '700', color: colors.primary },
  fileMetaBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: colors.background,
    borderRadius: radius.sm,
    paddingHorizontal: spacing.sm,
    paddingVertical: 7,
  },
  fileName: { fontSize: 12, color: colors.textSecondary, flex: 1 },
  ketText: { fontSize: 12, color: colors.textSecondary, lineHeight: 18 },
  dateText: { fontSize: 11, color: colors.textMuted },
  actionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    paddingTop: spacing.sm,
  },
  previewBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: colors.primary,
    paddingVertical: 9,
    borderRadius: radius.sm,
  },
  previewBtnText: { fontSize: 13, fontWeight: '700', color: '#FFFFFF' },
  iconActionBtn: {
    width: 38,
    height: 38,
    borderRadius: radius.sm,
    backgroundColor: colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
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
  },
  modalTitle: { fontSize: 17, fontWeight: '800', color: colors.textPrimary },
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
  textArea: { minHeight: 68, textAlignVertical: 'top' },
  modeRow: { flexDirection: 'row', gap: spacing.xs },
  modeBtn: {
    flex: 1,
    paddingVertical: 9,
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
  modeBtnText: { fontSize: 12, fontWeight: '600', color: colors.textSecondary },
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
    paddingVertical: 14,
    paddingHorizontal: spacing.md,
    marginTop: spacing.xs,
  },
  pickFileText: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.primary,
    flexShrink: 1,
  },
  saveBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
    backgroundColor: colors.primary,
    paddingVertical: 13,
    borderRadius: radius.sm,
    marginTop: spacing.md,
  },
  saveBtnText: { fontSize: 14, fontWeight: '700', color: '#FFFFFF' },
});
