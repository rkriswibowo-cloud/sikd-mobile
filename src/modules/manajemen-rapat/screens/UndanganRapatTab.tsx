import React, { useState } from 'react';
import {
  Alert,
  Linking,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as DocumentPicker from 'expo-document-picker';
import { Card } from '../../../core/components/Card';
import { StatusBadge, type BadgeTone } from '../../../core/components/StatusBadge';
import { colors, radius, spacing } from '../../../core/theme';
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
];

export function UndanganRapatTab() {
  const {
    invitations,
    addInvitation,
    updateInvitationStatus,
    updateInvitationAttachment,
  } = useManajemenRapat();

  const [filter, setFilter] = useState<'Semua' | MeetingStatus>('Semua');
  const [modalVisible, setModalVisible] = useState(false);

  // Form state untuk undangan baru
  const [judul, setJudul] = useState('');
  const [nomorSurat, setNomorSurat] = useState('');
  const [tanggal, setTanggal] = useState('');
  const [waktu, setWaktu] = useState('');
  const [lokasi, setLokasi] = useState('');
  const [pimpinanRapat, setPimpinanRapat] = useState('');
  const [agenda, setAgenda] = useState('');

  // Attachment state untuk modal buat undangan
  const [attachMode, setAttachMode] = useState<'none' | AttachmentSource>('none');
  const [pickedFile, setPickedFile] = useState<InvitationAttachment | null>(null);
  const [driveUrl, setDriveUrl] = useState('');
  const [driveLabel, setDriveLabel] = useState('');

  // Modal khusus edit lampiran pada undangan yang sudah ada
  const [editingAttachmentFor, setEditingAttachmentFor] =
    useState<MeetingInvitation | null>(null);
  const [editMode, setEditMode] = useState<AttachmentSource>('file');
  const [editFile, setEditFile] = useState<InvitationAttachment | null>(null);
  const [editDriveUrl, setEditDriveUrl] = useState('');
  const [editDriveLabel, setEditDriveLabel] = useState('');

  const filtered =
    filter === 'Semua'
      ? invitations
      : invitations.filter((item) => item.status === filter);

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
        onPicked({
          source: 'file',
          label: asset.name,
          uriOrUrl: asset.uri,
          mimeType: asset.mimeType,
        });
      }
    } catch {
      Alert.alert('Gagal', 'Tidak dapat memilih file dari perangkat.');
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
        Alert.alert('Info Tautan', att.uriOrUrl);
      }
      return;
    }

    Alert.alert(
      'Softfile Undangan',
      `File: ${att.label}\nLokasi: ${att.uriOrUrl}`,
      [
        { text: 'Tutup', style: 'cancel' },
        {
          text: 'Coba Buka',
          onPress: () => {
            Linking.openURL(att.uriOrUrl).catch(() => {
              Alert.alert(
                'Info',
                'Preview file lokal tersedia saat dijalankan di perangkat Android/iOS.'
              );
            });
          },
        },
      ]
    );
  };

  const handleCreate = () => {
    if (!judul.trim()) return;

    let lampiran: InvitationAttachment | undefined;
    if (attachMode === 'file' && pickedFile) {
      lampiran = pickedFile;
    } else if (attachMode === 'drive' && driveUrl.trim()) {
      lampiran = buildDriveAttachment(driveUrl, driveLabel);
      if (!lampiran) return;
    }

    addInvitation({
      nomorSurat: nomorSurat.trim() || '045/UN.FK/UND/XII/2026',
      judul: judul.trim(),
      tanggal: tanggal.trim() || '28 Des 2026',
      waktu: waktu.trim() || '09:00 - 11:00 WIB',
      lokasi: lokasi.trim() || 'Ruang Sidang Dekanat',
      pimpinanRapat: pimpinanRapat.trim() || 'Dekan Fakultas',
      agenda: agenda.trim() || 'Pembahasan agenda kinerja fakultas.',
      status: 'Terjadwal',
      jumlahUndangan: 10,
      lampiran,
    });

    setJudul('');
    setNomorSurat('');
    setTanggal('');
    setWaktu('');
    setLokasi('');
    setPimpinanRapat('');
    setAgenda('');
    setAttachMode('none');
    setPickedFile(null);
    setDriveUrl('');
    setDriveLabel('');
    setModalVisible(false);
  };

  const openAttachmentEditor = (item: MeetingInvitation) => {
    setEditingAttachmentFor(item);
    if (item.lampiran?.source === 'drive') {
      setEditMode('drive');
      setEditDriveUrl(item.lampiran.uriOrUrl);
      setEditDriveLabel(item.lampiran.label);
      setEditFile(null);
    } else if (item.lampiran?.source === 'file') {
      setEditMode('file');
      setEditFile(item.lampiran);
      setEditDriveUrl('');
      setEditDriveLabel('');
    } else {
      setEditMode('file');
      setEditFile(null);
      setEditDriveUrl('');
      setEditDriveLabel('');
    }
  };

  const handleSaveAttachmentEdit = () => {
    if (!editingAttachmentFor) return;
    if (editMode === 'file') {
      if (!editFile) {
        Alert.alert('Pilih File', 'Silakan pilih softfile undangan terlebih dahulu.');
        return;
      }
      updateInvitationAttachment(editingAttachmentFor.id, editFile);
    } else {
      const att = buildDriveAttachment(editDriveUrl, editDriveLabel);
      if (!att) return;
      updateInvitationAttachment(editingAttachmentFor.id, att);
    }
    setEditingAttachmentFor(null);
  };

  return (
    <View style={styles.root}>
      <ScrollView contentContainerStyle={styles.content}>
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

          <TouchableOpacity
            style={styles.addBtn}
            onPress={() => setModalVisible(true)}
          >
            <Ionicons name="add" size={18} color="#fff" />
            <Text style={styles.addBtnText}>Buat</Text>
          </TouchableOpacity>
        </View>

        {filtered.map((item) => (
          <Card key={item.id} style={styles.card}>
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
                  onPress={() => openAttachmentEditor(item)}
                >
                  <Ionicons
                    name="attach-outline"
                    size={14}
                    color={colors.textSecondary}
                  />
                  <Text style={styles.ghostBtnText}>
                    {item.lampiran ? 'Ganti File/URL' : 'Lampirkan'}
                  </Text>
                </TouchableOpacity>

                {item.status === 'Terjadwal' && (
                  <TouchableOpacity
                    style={styles.secondaryBtn}
                    onPress={() =>
                      updateInvitationStatus(item.id, 'Berlangsung')
                    }
                  >
                    <Text style={styles.secondaryBtnText}>Mulai Rapat</Text>
                  </TouchableOpacity>
                )}
                {item.status === 'Berlangsung' && (
                  <TouchableOpacity
                    style={styles.primarySmallBtn}
                    onPress={() => updateInvitationStatus(item.id, 'Selesai')}
                  >
                    <Text style={styles.primarySmallBtnText}>
                      Tandai Selesai
                    </Text>
                  </TouchableOpacity>
                )}
              </View>
            </View>
          </Card>
        ))}
      </ScrollView>

      {/* Modal Buat Undangan Rapat */}
      <Modal visible={modalVisible} animationType="slide" transparent>
        <View style={styles.modalBackdrop}>
          <View style={styles.modalSheet}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Buat Undangan Rapat</Text>
              <TouchableOpacity onPress={() => setModalVisible(false)}>
                <Ionicons name="close" size={22} color={colors.textSecondary} />
              </TouchableOpacity>
            </View>

            <ScrollView contentContainerStyle={styles.formGap}>
              <TextInput
                placeholder="Judul Rapat *"
                value={judul}
                onChangeText={setJudul}
                style={styles.input}
              />
              <TextInput
                placeholder="Nomor Surat (opsional)"
                value={nomorSurat}
                onChangeText={setNomorSurat}
                style={styles.input}
              />
              <TextInput
                placeholder="Tanggal (mis. 28 Des 2026)"
                value={tanggal}
                onChangeText={setTanggal}
                style={styles.input}
              />
              <TextInput
                placeholder="Waktu (mis. 09:00 - 11:00 WIB)"
                value={waktu}
                onChangeText={setWaktu}
                style={styles.input}
              />
              <TextInput
                placeholder="Lokasi / Link Meeting"
                value={lokasi}
                onChangeText={setLokasi}
                style={styles.input}
              />
              <TextInput
                placeholder="Pimpinan Rapat"
                value={pimpinanRapat}
                onChangeText={setPimpinanRapat}
                style={styles.input}
              />
              <TextInput
                placeholder="Agenda Singkat"
                value={agenda}
                onChangeText={setAgenda}
                multiline
                numberOfLines={3}
                style={[styles.input, styles.textArea]}
              />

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
                    value={driveUrl}
                    onChangeText={setDriveUrl}
                    autoCapitalize="none"
                    keyboardType="url"
                    style={styles.input}
                  />
                  <TextInput
                    placeholder="Nama Dokumen (opsional)"
                    value={driveLabel}
                    onChangeText={setDriveLabel}
                    style={styles.input}
                  />
                </View>
              ) : null}

              <TouchableOpacity style={styles.submitBtn} onPress={handleCreate}>
                <Text style={styles.submitBtnText}>Simpan Undangan</Text>
              </TouchableOpacity>
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* Modal Lampirkan / Ganti File atau URL Drive */}
      <Modal
        visible={Boolean(editingAttachmentFor)}
        animationType="slide"
        transparent
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalSheet}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Lampiran Undangan</Text>
              <TouchableOpacity onPress={() => setEditingAttachmentFor(null)}>
                <Ionicons name="close" size={22} color={colors.textSecondary} />
              </TouchableOpacity>
            </View>

            <View style={styles.formGap}>
              <View style={styles.modeRow}>
                <TouchableOpacity
                  style={[
                    styles.modeBtn,
                    editMode === 'file' && styles.modeBtnActive,
                  ]}
                  onPress={() => setEditMode('file')}
                >
                  <Text
                    style={[
                      styles.modeBtnText,
                      editMode === 'file' && styles.modeBtnTextActive,
                    ]}
                  >
                    Upload Softfile
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[
                    styles.modeBtn,
                    editMode === 'drive' && styles.modeBtnActive,
                  ]}
                  onPress={() => setEditMode('drive')}
                >
                  <Text
                    style={[
                      styles.modeBtnText,
                      editMode === 'drive' && styles.modeBtnTextActive,
                    ]}
                  >
                    URL Google Drive
                  </Text>
                </TouchableOpacity>
              </View>

              {editMode === 'file' ? (
                <TouchableOpacity
                  style={styles.pickFileBtn}
                  onPress={() => pickSoftfile(setEditFile)}
                >
                  <Ionicons
                    name="document-attach-outline"
                    size={18}
                    color={colors.primary}
                  />
                  <Text style={styles.pickFileText}>
                    {editFile
                      ? editFile.label
                      : 'Pilih Softfile (PDF / DOC / Gambar)'}
                  </Text>
                </TouchableOpacity>
              ) : (
                <>
                  <TextInput
                    placeholder="URL Google Drive (https://drive.google.com/...)"
                    value={editDriveUrl}
                    onChangeText={setEditDriveUrl}
                    autoCapitalize="none"
                    keyboardType="url"
                    style={styles.input}
                  />
                  <TextInput
                    placeholder="Nama Dokumen (opsional)"
                    value={editDriveLabel}
                    onChangeText={setEditDriveLabel}
                    style={styles.input}
                  />
                </>
              )}

              <View style={styles.editFooterRow}>
                {editingAttachmentFor?.lampiran ? (
                  <TouchableOpacity
                    style={styles.removeBtn}
                    onPress={() => {
                      if (editingAttachmentFor) {
                        updateInvitationAttachment(
                          editingAttachmentFor.id,
                          undefined
                        );
                        setEditingAttachmentFor(null);
                      }
                    }}
                  >
                    <Text style={styles.removeBtnText}>Hapus Lampiran</Text>
                  </TouchableOpacity>
                ) : null}
                <TouchableOpacity
                  style={[styles.submitBtn, { flex: 1, marginTop: 0 }]}
                  onPress={handleSaveAttachmentEdit}
                >
                  <Text style={styles.submitBtnText}>Simpan Lampiran</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  content: { padding: spacing.lg, gap: spacing.md, paddingBottom: 32 },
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
    borderColor: '#BFDBFE',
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
  ghostBtnText: { fontSize: 12, fontWeight: '600', color: colors.textSecondary },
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
    backgroundColor: 'rgba(15, 23, 42, 0.45)',
    justifyContent: 'flex-end',
  },
  modalSheet: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: radius.lg,
    borderTopRightRadius: radius.lg,
    padding: spacing.lg,
    maxHeight: '88%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  modalTitle: { fontSize: 17, fontWeight: '700', color: colors.textPrimary },
  formGap: { gap: spacing.sm, paddingBottom: 24 },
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
  editFooterRow: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginTop: spacing.sm,
  },
  removeBtn: {
    paddingHorizontal: spacing.md,
    paddingVertical: 12,
    borderRadius: radius.sm,
    backgroundColor: colors.dangerBg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  removeBtnText: { fontSize: 13, fontWeight: '700', color: colors.danger },
  submitBtn: {
    backgroundColor: colors.primary,
    paddingVertical: 12,
    borderRadius: radius.sm,
    alignItems: 'center',
    marginTop: spacing.sm,
  },
  submitBtnText: { color: '#fff', fontSize: 14, fontWeight: '700' },
});
