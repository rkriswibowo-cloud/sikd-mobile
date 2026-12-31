import React, { useEffect, useState } from 'react';
import {
  Alert,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Card } from '../../../core/components/Card';
import { DatePickerField } from '../../../core/components/DateTimePickerField';
import { KeyboardModalWrapper } from '../../../core/components/KeyboardModalWrapper';
import { PaginationBar } from '../../../core/components/PaginationBar';
import { useConfirm } from '../../../core/confirmStore';
import { colors, radius, spacing } from '../../../core/theme';
import { useToast } from '../../../core/toastStore';
import { BeritaAcaraModal } from '../components/BeritaAcaraModal';
import { MeetingDropdownPicker } from '../components/MeetingDropdownPicker';
import { useManajemenRapat } from '../store';
import type { ActionItem, NotulensiRow } from '../types';

export function NotulensiRapatTab() {
  const { confirm } = useConfirm();
  const { showToast } = useToast();
  const {
    invitations,
    attendance,
    photos,
    minutes,
    toggleActionItem,
    addActionItem,
    updateActionItem,
    deleteActionItem,
    saveMinutesSummary,
    addNotulensiRow,
    updateNotulensiRow,
    deleteNotulensiRow,
  } = useManajemenRapat();

  const [selectedMeetingId, setSelectedMeetingId] = useState(
    invitations.find((i) => i.id === 'rapat-2')?.id ?? invitations[0]?.id ?? ''
  );
  const [beritaAcaraVisible, setBeritaAcaraVisible] = useState(false);

  const [page, setPage] = useState(1);
  const PAGE_SIZE = 5;

  const currentMinutes = minutes.find((m) => m.meetingId === selectedMeetingId);
  const tableRows = currentMinutes?.tabelNotulensi ?? [];

  const totalPages = Math.max(1, Math.ceil(tableRows.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const paginatedRows = tableRows.slice(
    (safePage - 1) * PAGE_SIZE,
    safePage * PAGE_SIZE
  );

  const [editing, setEditing] = useState(false);
  const [notulis, setNotulis] = useState('');
  const [ringkasan, setRingkasan] = useState('');
  const [keputusanBaru, setKeputusanBaru] = useState('');

  // Modal Create / Edit baris Tabel Notulensi
  const [rowModalVisible, setRowModalVisible] = useState(false);
  const [editingRowId, setEditingRowId] = useState<string | null>(null);
  const [rowAgenda, setRowAgenda] = useState('');
  const [rowPembahasan, setRowPembahasan] = useState('');
  const [rowRencana, setRowRencana] = useState('');
  const [rowPic, setRowPic] = useState('');

  // Modal Create / Edit Tindak Lanjut (Action Items)
  const [actionModalVisible, setActionModalVisible] = useState(false);
  const [editingActionId, setEditingActionId] = useState<string | null>(null);
  const [actTugas, setActTugas] = useState('');
  const [actPic, setActPic] = useState('');
  const [actTenggat, setActTenggat] = useState('');

  const openCreateActionModal = () => {
    setEditingActionId(null);
    setActTugas('');
    setActPic('');
    setActTenggat('');
    setActionModalVisible(true);
  };

  const openEditActionModal = (act: ActionItem) => {
    setEditingActionId(act.id);
    setActTugas(act.tugas);
    setActPic(act.penanggungJawab);
    setActTenggat(act.tenggat === '-' ? '' : act.tenggat);
    setActionModalVisible(true);
  };

  const handleSaveAction = () => {
    if (!currentMinutes) return;
    if (!actTugas.trim()) {
      Alert.alert('Validasi', 'Tugas / rencana tindak lanjut wajib diisi.');
      return;
    }
    const payload = {
      tugas: actTugas.trim(),
      penanggungJawab: actPic.trim() || '-',
      tenggat: actTenggat.trim() || '-',
    };
    if (editingActionId) {
      updateActionItem(currentMinutes.id, editingActionId, payload);
      showToast('Tindak lanjut diperbarui.', 'success');
    } else {
      addActionItem(currentMinutes.id, payload);
      showToast('Tindak lanjut ditambahkan.', 'success');
    }
    setActionModalVisible(false);
  };

  const confirmDeleteAction = (act: ActionItem) => {
    if (!currentMinutes) return;
    confirm({
      title: 'Hapus Tindak Lanjut?',
      message: `Tindak lanjut "${act.tugas}" akan dihapus permanen.`,
      confirmLabel: 'Ya, Hapus',
      cancelLabel: 'Batal',
      tone: 'danger',
      icon: 'trash-outline',
      onConfirm: () => {
        deleteActionItem(currentMinutes.id, act.id);
        showToast('Tindak lanjut dihapus.', 'info');
      },
    });
  };

  useEffect(() => {
    setNotulis(currentMinutes?.notulis ?? '');
    setRingkasan(currentMinutes?.ringkasan ?? '');
    setKeputusanBaru('');
    setEditing(false);
    setPage(1);
  }, [selectedMeetingId, currentMinutes]);

  const handleSave = () => {
    if (!ringkasan.trim() || !selectedMeetingId) return;
    saveMinutesSummary(
      selectedMeetingId,
      notulis.trim() || 'Sekretariat Dekanat',
      ringkasan.trim(),
      keputusanBaru.trim() || undefined
    );
    setKeputusanBaru('');
    setEditing(false);
    showToast('Ringkasan notulensi berhasil disimpan.', 'success');
  };

  const openAddRowModal = () => {
    setEditingRowId(null);
    setRowAgenda('');
    setRowPembahasan('');
    setRowRencana('');
    setRowPic('');
    setRowModalVisible(true);
  };

  const openEditRowModal = (row: NotulensiRow) => {
    setEditingRowId(row.id);
    setRowAgenda(row.agenda);
    setRowPembahasan(row.pembahasan);
    setRowRencana(row.rencanaTindakLanjut);
    setRowPic(row.pic);
    setRowModalVisible(true);
  };

  const handleSaveRow = () => {
    if (!rowAgenda.trim() || !rowPembahasan.trim()) {
      Alert.alert('Validasi', 'Agenda dan Pembahasan wajib diisi.');
      return;
    }

    const payload = {
      agenda: rowAgenda.trim(),
      pembahasan: rowPembahasan.trim(),
      rencanaTindakLanjut: rowRencana.trim() || '-',
      pic: rowPic.trim() || 'Sekretariat Dekanat',
    };

    if (editingRowId && currentMinutes) {
      updateNotulensiRow(currentMinutes.id, editingRowId, payload);
      showToast('Baris notulensi berhasil diperbarui.', 'success');
    } else if (selectedMeetingId) {
      addNotulensiRow(selectedMeetingId, { ...payload, selesai: false });
      showToast('Baris notulensi berhasil ditambahkan.', 'success');
    }

    setRowModalVisible(false);
  };

  const confirmDeleteRow = (row: NotulensiRow) => {
    if (!currentMinutes) return;
    confirm({
      title: 'Hapus Baris Notulensi?',
      message: `Agenda "${row.agenda}" akan dihapus dari tabel notulensi.`,
      confirmLabel: 'Ya, Hapus',
      cancelLabel: 'Batal',
      tone: 'danger',
      icon: 'trash-outline',
      onConfirm: () => {
        deleteNotulensiRow(currentMinutes.id, row.id);
        showToast('Baris notulensi dihapus.', 'info');
      },
    });
  };

  return (
    <View style={{ flex: 1 }}>
      <ScrollView contentContainerStyle={styles.content}>
        <MeetingDropdownPicker
          invitations={invitations}
          selectedMeetingId={selectedMeetingId}
          onSelect={setSelectedMeetingId}
        />

        {invitations.find((i) => i.id === selectedMeetingId) ? (
          <TouchableOpacity
            style={styles.beritaAcaraBtn}
            onPress={() => setBeritaAcaraVisible(true)}
            activeOpacity={0.85}
          >
            <Ionicons name="print-outline" size={18} color="#FFFFFF" />
            <Text style={styles.beritaAcaraBtnText}>
              Cetak / PDF Berita Acara (Landscape)
            </Text>
          </TouchableOpacity>
        ) : null}

        {/* Tabel Notulensi Rapat: Agenda, Pembahasan, Rencana Tindak Lanjut, PIC */}
        <Card style={styles.tableCard}>
          <View style={styles.headerRow}>
            <View style={{ flex: 1 }}>
              <Text style={styles.cardTitle}>Tabel Notulensi Rapat</Text>
              <Text style={styles.metaText}>
                Agenda, Pembahasan, Rencana Tindak Lanjut & PIC
              </Text>
            </View>
            <TouchableOpacity style={styles.addRowBtn} onPress={openAddRowModal}>
              <Ionicons name="add" size={16} color="#fff" />
              <Text style={styles.addRowBtnText}>Tambah</Text>
            </TouchableOpacity>
          </View>

          {tableRows.length === 0 ? (
            <Text style={styles.emptyText}>
              Belum ada baris notulensi. Ketuk "+ Tambah" untuk mengisi agenda,
              pembahasan, rencana tindak lanjut, dan PIC.
            </Text>
          ) : (
            <ScrollView horizontal showsHorizontalScrollIndicator>
              <View style={styles.tableWrap}>
                {/* Table Header */}
                <View style={[styles.tableRow, styles.tableHeader]}>
                  <Text style={[styles.th, styles.colNo]}>No</Text>
                  <Text style={[styles.th, styles.colAgenda]}>Agenda</Text>
                  <Text style={[styles.th, styles.colPembahasan]}>
                    Pembahasan
                  </Text>
                  <Text style={[styles.th, styles.colRtl]}>
                    Rencana Tindak Lanjut
                  </Text>
                  <Text style={[styles.th, styles.colPic]}>PIC</Text>
                  <Text style={[styles.th, styles.colAksi]}>Aksi</Text>
                </View>

                {/* Table Rows */}
                {paginatedRows.map((row, idx) => (
                  <View
                    key={row.id}
                    style={[
                      styles.tableRow,
                      idx % 2 === 1 && styles.tableRowAlt,
                    ]}
                  >
                    <Text style={[styles.td, styles.colNo]}>
                      {(safePage - 1) * PAGE_SIZE + idx + 1}
                    </Text>
                    <Text style={[styles.td, styles.colAgenda, styles.tdBold]}>
                      {row.agenda}
                    </Text>
                    <Text style={[styles.td, styles.colPembahasan]}>
                      {row.pembahasan}
                    </Text>
                    <Text style={[styles.td, styles.colRtl]}>
                      {row.rencanaTindakLanjut}
                    </Text>
                    <View style={[styles.colPic, { justifyContent: 'center' }]}>
                      <View style={styles.picBadge}>
                        <Text style={styles.picBadgeText}>{row.pic}</Text>
                      </View>
                    </View>
                    <View style={[styles.colAksi, styles.aksiCell]}>
                      {currentMinutes ? (
                        <TouchableOpacity
                          onPress={() =>
                            updateNotulensiRow(currentMinutes.id, row.id, {
                              selesai: !row.selesai,
                            })
                          }
                        >
                          <Ionicons
                            name={row.selesai ? 'checkbox' : 'square-outline'}
                            size={18}
                            color={
                              row.selesai ? colors.success : colors.textMuted
                            }
                          />
                        </TouchableOpacity>
                      ) : null}
                      <TouchableOpacity onPress={() => openEditRowModal(row)}>
                        <Ionicons
                          name="create-outline"
                          size={18}
                          color={colors.primary}
                        />
                      </TouchableOpacity>
                      <TouchableOpacity onPress={() => confirmDeleteRow(row)}>
                        <Ionicons
                          name="trash-outline"
                          size={18}
                          color={colors.danger}
                        />
                      </TouchableOpacity>
                    </View>
                  </View>
                ))}
              </View>
            </ScrollView>
          )}
          {tableRows.length > 0 ? (
            <PaginationBar
              currentPage={safePage}
              totalItems={tableRows.length}
              pageSize={PAGE_SIZE}
              onPageChange={setPage}
            />
          ) : null}
        </Card>

        {editing || !currentMinutes ? (
          <Card style={styles.formCard}>
            <Text style={styles.cardTitle}>
              {currentMinutes
                ? 'Perbarui Ringkasan Notulensi'
                : 'Buat Ringkasan Notulensi'}
            </Text>
            <TextInput
              placeholder="Nama Notulis"
              placeholderTextColor={colors.textMuted}
              value={notulis}
              onChangeText={setNotulis}
              style={styles.input}
            />
            <TextInput
              placeholder="Ringkasan Pembahasan Rapat *"
              placeholderTextColor={colors.textMuted}
              value={ringkasan}
              onChangeText={setRingkasan}
              multiline
              numberOfLines={4}
              style={[styles.input, styles.textArea]}
            />
            <TextInput
              placeholder="Tambah Poin Keputusan Rapat (opsional)"
              placeholderTextColor={colors.textMuted}
              value={keputusanBaru}
              onChangeText={setKeputusanBaru}
              style={styles.input}
            />
            <View style={styles.btnRow}>
              {currentMinutes ? (
                <TouchableOpacity
                  style={styles.cancelBtn}
                  onPress={() => setEditing(false)}
                >
                  <Text style={styles.cancelBtnText}>Batal</Text>
                </TouchableOpacity>
              ) : null}
              <TouchableOpacity style={styles.saveBtn} onPress={handleSave}>
                <Text style={styles.saveBtnText}>Simpan Notulensi</Text>
              </TouchableOpacity>
            </View>
          </Card>
        ) : (
          <>
            <Card style={styles.card}>
              <View style={styles.headerRow}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.cardTitle}>Ringkasan Pembahasan</Text>
                  <Text style={styles.metaText}>
                    Notulis: {currentMinutes.notulis} • Diperbarui{' '}
                    {currentMinutes.updatedAt}
                  </Text>
                </View>
                <TouchableOpacity
                  style={styles.editBtn}
                  onPress={() => setEditing(true)}
                >
                  <Ionicons
                    name="create-outline"
                    size={16}
                    color={colors.primary}
                  />
                  <Text style={styles.editBtnText}>Edit</Text>
                </TouchableOpacity>
              </View>
              <Text style={styles.bodyText}>{currentMinutes.ringkasan}</Text>
            </Card>

            <Card style={styles.card}>
              <Text style={styles.cardTitle}>Keputusan Rapat</Text>
              {currentMinutes.keputusan.length === 0 ? (
                <Text style={styles.emptyText}>
                  Belum ada keputusan tercatat.
                </Text>
              ) : (
                currentMinutes.keputusan.map((item, idx) => (
                  <View key={`${idx}-${item}`} style={styles.bulletRow}>
                    <Text style={styles.bulletNum}>{idx + 1}.</Text>
                    <Text style={styles.bulletText}>{item}</Text>
                  </View>
                ))
              )}
            </Card>

            <Card style={styles.card}>
              <View style={styles.headerRow}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.cardTitle}>
                    Tindak Lanjut (Action Items)
                  </Text>
                  <Text style={styles.metaText}>
                    Daftar tugas, PIC, tenggat & status penyelesaian
                  </Text>
                </View>
                <TouchableOpacity
                  style={styles.addRowBtn}
                  onPress={openCreateActionModal}
                >
                  <Ionicons name="add" size={16} color="#fff" />
                  <Text style={styles.addRowBtnText}>Tambah</Text>
                </TouchableOpacity>
              </View>
              {currentMinutes.tindakLanjut.length === 0 ? (
                <Text style={styles.emptyText}>
                  Belum ada tindak lanjut. Ketuk "+ Tambah" untuk menambahkan
                  action item baru.
                </Text>
              ) : (
                currentMinutes.tindakLanjut.map((act) => (
                  <View key={act.id} style={styles.actionItem}>
                    <TouchableOpacity
                      style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}
                      onPress={() => toggleActionItem(currentMinutes.id, act.id)}
                      activeOpacity={0.75}
                    >
                      <Ionicons
                        name={act.selesai ? 'checkbox' : 'square-outline'}
                        size={20}
                        color={act.selesai ? colors.success : colors.textMuted}
                      />
                      <View style={{ flex: 1 }}>
                        <Text
                          style={[
                            styles.actionTitle,
                            act.selesai && styles.actionDone,
                          ]}
                        >
                          {act.tugas}
                        </Text>
                        <Text style={styles.actionMeta}>
                          PIC: {act.penanggungJawab} • Tenggat: {act.tenggat}
                        </Text>
                      </View>
                    </TouchableOpacity>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                      <TouchableOpacity
                        onPress={() => openEditActionModal(act)}
                        accessibilityLabel="Edit tindak lanjut"
                      >
                        <Ionicons
                          name="create-outline"
                          size={18}
                          color={colors.primary}
                        />
                      </TouchableOpacity>
                      <TouchableOpacity
                        onPress={() => confirmDeleteAction(act)}
                        accessibilityLabel="Hapus tindak lanjut"
                      >
                        <Ionicons
                          name="trash-outline"
                          size={18}
                          color={colors.danger}
                        />
                      </TouchableOpacity>
                    </View>
                  </View>
                ))
              )}
            </Card>
          </>
        )}
      </ScrollView>

      {/* Modal Tambah / Edit Baris Tabel Notulensi */}
      <Modal visible={rowModalVisible} animationType="slide" transparent>
        <KeyboardModalWrapper style={styles.modalBackdrop}>
          <View style={styles.modalSheet}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>
                {editingRowId
                  ? 'Edit Baris Notulensi'
                  : 'Tambah Baris Notulensi'}
              </Text>
              <TouchableOpacity onPress={() => setRowModalVisible(false)}>
                <Ionicons name="close" size={22} color={colors.textSecondary} />
              </TouchableOpacity>
            </View>

            <ScrollView
              contentContainerStyle={styles.formGap}
              keyboardShouldPersistTaps="handled"
            >
              <TextInput
                placeholder="Agenda Rapat *"
                placeholderTextColor={colors.textMuted}
                value={rowAgenda}
                onChangeText={setRowAgenda}
                style={styles.input}
              />
              <TextInput
                placeholder="Pembahasan *"
                placeholderTextColor={colors.textMuted}
                value={rowPembahasan}
                onChangeText={setRowPembahasan}
                multiline
                numberOfLines={3}
                style={[styles.input, styles.textArea]}
              />
              <TextInput
                placeholder="Rencana Tindak Lanjut"
                placeholderTextColor={colors.textMuted}
                value={rowRencana}
                onChangeText={setRowRencana}
                multiline
                numberOfLines={3}
                style={[styles.input, styles.textArea]}
              />
              <TextInput
                placeholder="PIC (Penanggung Jawab)"
                placeholderTextColor={colors.textMuted}
                value={rowPic}
                onChangeText={setRowPic}
                style={styles.input}
              />

              <TouchableOpacity style={styles.saveBtn} onPress={handleSaveRow}>
                <Text style={styles.saveBtnText}>
                  {editingRowId ? 'Simpan Perubahan' : 'Tambahkan ke Tabel'}
                </Text>
              </TouchableOpacity>
            </ScrollView>
          </View>
        </KeyboardModalWrapper>
      </Modal>

      {/* Modal Tambah / Edit Tindak Lanjut (Action Items) */}
      <Modal
        visible={actionModalVisible}
        animationType="slide"
        transparent
        onRequestClose={() => setActionModalVisible(false)}
      >
        <KeyboardModalWrapper style={styles.modalBackdrop}>
          <View style={styles.modalSheet}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>
                {editingActionId
                  ? 'Edit Tindak Lanjut'
                  : 'Tambah Tindak Lanjut'}
              </Text>
              <TouchableOpacity onPress={() => setActionModalVisible(false)}>
                <Ionicons name="close" size={22} color={colors.textSecondary} />
              </TouchableOpacity>
            </View>

            <ScrollView
              contentContainerStyle={styles.formGap}
              keyboardShouldPersistTaps="handled"
            >
              <TextInput
                placeholder="Tugas / Rencana Tindak Lanjut *"
                placeholderTextColor={colors.textMuted}
                value={actTugas}
                onChangeText={setActTugas}
                multiline
                numberOfLines={3}
                style={[styles.input, styles.textArea]}
              />
              <TextInput
                placeholder="PIC (Penanggung Jawab)"
                placeholderTextColor={colors.textMuted}
                value={actPic}
                onChangeText={setActPic}
                style={styles.input}
              />
              <DatePickerField
                value={actTenggat}
                placeholder="Pilih Tenggat Waktu"
                onChange={setActTenggat}
              />

              <TouchableOpacity
                style={styles.saveBtn}
                onPress={handleSaveAction}
              >
                <Text style={styles.saveBtnText}>
                  {editingActionId
                    ? 'Simpan Perubahan'
                    : 'Tambahkan Tindak Lanjut'}
                </Text>
              </TouchableOpacity>
            </ScrollView>
          </View>
        </KeyboardModalWrapper>
      </Modal>

      <BeritaAcaraModal
        visible={beritaAcaraVisible}
        onClose={() => setBeritaAcaraVisible(false)}
        invitation={
          invitations.find((i) => i.id === selectedMeetingId) ?? null
        }
        minutes={currentMinutes}
        attendance={attendance.filter((a) => a.meetingId === selectedMeetingId)}
        photos={photos.filter((p) => p.meetingId === selectedMeetingId)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  content: { padding: spacing.lg, gap: spacing.md, paddingBottom: 32 },
  beritaAcaraBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: colors.primary,
    paddingVertical: 11,
    paddingHorizontal: spacing.md,
    borderRadius: radius.sm,
  },
  beritaAcaraBtnText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
  },
  sectionLabel: { fontSize: 12, fontWeight: '700', color: colors.textSecondary },
  meetingPills: { gap: spacing.xs },
  pill: {
    maxWidth: 220,
    paddingHorizontal: spacing.md,
    paddingVertical: 8,
    borderRadius: radius.full,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  pillActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  pillText: { fontSize: 12, fontWeight: '600', color: colors.textSecondary },
  pillTextActive: { color: '#fff' },
  tableCard: { gap: spacing.sm },
  addRowBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: colors.secondary,
    paddingHorizontal: spacing.md,
    paddingVertical: 7,
    borderRadius: radius.sm,
  },
  addRowBtnText: { color: '#fff', fontSize: 12, fontWeight: '700' },
  tableWrap: {
    minWidth: 740,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.sm,
    overflow: 'hidden',
  },
  tableRow: {
    flexDirection: 'row',
    alignItems: 'stretch',
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    backgroundColor: colors.surface,
  },
  tableRowAlt: {
    backgroundColor: colors.surfaceMuted,
  },
  tableHeader: {
    backgroundColor: colors.primary,
  },
  th: {
    fontSize: 12,
    fontWeight: '800',
    color: '#FFFFFF',
    paddingVertical: 10,
    paddingHorizontal: 10,
  },
  td: {
    fontSize: 12,
    color: colors.textSecondary,
    paddingVertical: 10,
    paddingHorizontal: 10,
    lineHeight: 18,
  },
  tdBold: {
    fontWeight: '700',
    color: colors.primary,
  },
  colNo: { width: 42, textAlign: 'center' },
  colAgenda: { width: 150 },
  colPembahasan: { width: 200 },
  colRtl: { width: 190 },
  colPic: { width: 130, paddingHorizontal: 8, paddingVertical: 8 },
  colAksi: { width: 92 },
  aksiCell: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingHorizontal: 6,
  },
  picBadge: {
    backgroundColor: colors.primaryLight,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: radius.full,
    alignSelf: 'flex-start',
  },
  picBadgeText: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.primary,
  },
  card: { gap: spacing.sm },
  formCard: { gap: spacing.sm },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: spacing.sm,
  },
  cardTitle: { fontSize: 15, fontWeight: '700', color: colors.textPrimary },
  metaText: { fontSize: 11, color: colors.textMuted, marginTop: 2 },
  editBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: spacing.sm,
    paddingVertical: 4,
    borderRadius: radius.sm,
    backgroundColor: colors.primaryLight,
  },
  editBtnText: { fontSize: 12, fontWeight: '600', color: colors.primary },
  bodyText: { fontSize: 14, color: colors.textSecondary, lineHeight: 20 },
  bulletRow: { flexDirection: 'row', gap: spacing.xs, alignItems: 'flex-start' },
  bulletNum: { fontSize: 13, fontWeight: '700', color: colors.primary },
  bulletText: { flex: 1, fontSize: 13, color: colors.textSecondary, lineHeight: 19 },
  emptyText: { fontSize: 13, color: colors.textMuted, fontStyle: 'italic' },
  actionItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.sm,
    paddingVertical: spacing.xs,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  actionTitle: { fontSize: 13, fontWeight: '600', color: colors.textPrimary },
  actionDone: { textDecorationLine: 'line-through', color: colors.textMuted },
  actionMeta: { fontSize: 11, color: colors.textSecondary, marginTop: 2 },
  input: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: 9,
    fontSize: 13,
    backgroundColor: colors.background,
  },
  textArea: { minHeight: 80, textAlignVertical: 'top' },
  btnRow: { flexDirection: 'row', gap: spacing.sm },
  cancelBtn: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: radius.sm,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
  },
  cancelBtnText: { fontSize: 13, fontWeight: '600', color: colors.textSecondary },
  saveBtn: {
    flex: 2,
    paddingVertical: 11,
    borderRadius: radius.sm,
    backgroundColor: colors.primary,
    alignItems: 'center',
  },
  saveBtnText: { fontSize: 13, fontWeight: '700', color: '#fff' },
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
    maxHeight: '85%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  modalTitle: { fontSize: 17, fontWeight: '700', color: colors.primary },
  formGap: { gap: spacing.sm, paddingBottom: 24 },
});
