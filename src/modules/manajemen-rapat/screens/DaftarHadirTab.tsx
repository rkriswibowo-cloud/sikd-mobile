import React, { useEffect, useMemo, useState } from 'react';
import {
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Card } from '../../../core/components/Card';
import { PaginationBar } from '../../../core/components/PaginationBar';
import { StatusBadge, type BadgeTone } from '../../../core/components/StatusBadge';
import { colors, radius, spacing } from '../../../core/theme';
import { useToast } from '../../../core/toastStore';
import { useMasterData } from '../../master-data/store';
import { MeetingDropdownPicker } from '../components/MeetingDropdownPicker';
import { useManajemenRapat } from '../store';
import type { AttendanceStatus } from '../types';

const statusTone: Record<AttendanceStatus, BadgeTone> = {
  Hadir: 'success',
  Izin: 'warning',
  'Tidak Hadir': 'danger',
  'Belum Konfirmasi': 'neutral',
};

const statusOptions: AttendanceStatus[] = ['Hadir', 'Izin', 'Tidak Hadir'];

function getInitials(name: string): string {
  const clean = name.replace(/^(Prof\.|Dr\.|Drs\.|Ir\.|H\.|Hj\.)\s*/gi, '');
  const parts = clean.split(' ').filter(Boolean);
  if (parts.length === 0) return 'P';
  if (parts.length === 1) return parts[0][0].toUpperCase();
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
}

export function DaftarHadirTab() {
  const { showToast } = useToast();
  const { invitations, attendance, updateAttendanceStatus, addParticipant } =
    useManajemenRapat();
  const { dosenList, jabatanList } = useMasterData();

  const [selectedMeetingId, setSelectedMeetingId] = useState(
    invitations[0]?.id ?? ''
  );
  const [addMode, setAddMode] = useState<'master' | 'manual'>('master');
  const [selectedDosenId, setSelectedDosenId] = useState('');
  const [dosenDropdownOpen, setDosenDropdownOpen] = useState(false);
  const [dosenSearch, setDosenSearch] = useState('');
  const [nama, setNama] = useState('');
  const [jabatan, setJabatan] = useState('');

  const [page, setPage] = useState(1);
  const PAGE_SIZE = 5;

  useEffect(() => {
    if (!selectedMeetingId && invitations.length > 0) {
      setSelectedMeetingId(invitations[0].id);
    }
  }, [invitations, selectedMeetingId]);

  const records = attendance.filter((r) => r.meetingId === selectedMeetingId);

  useEffect(() => {
    setPage(1);
  }, [selectedMeetingId]);

  const filteredDosen = useMemo(() => {
    const q = dosenSearch.trim().toLowerCase();
    if (!q) return dosenList;
    return dosenList.filter(
      (d) =>
        d.nama.toLowerCase().includes(q) ||
        d.jabatan.toLowerCase().includes(q) ||
        (d.prodi ?? '').toLowerCase().includes(q)
    );
  }, [dosenList, dosenSearch]);

  const selectedDosen = dosenList.find((d) => d.id === selectedDosenId);

  const existingNamesSet = useMemo(
    () => new Set(records.map((r) => r.nama.trim().toLowerCase())),
    [records]
  );

  const totalPages = Math.max(1, Math.ceil(records.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const paginatedRecords = records.slice(
    (safePage - 1) * PAGE_SIZE,
    safePage * PAGE_SIZE
  );

  const totalHadir = records.filter((r) => r.status === 'Hadir').length;
  const totalIzin = records.filter((r) => r.status === 'Izin').length;
  const totalBelum = records.filter(
    (r) => r.status === 'Belum Konfirmasi' || r.status === 'Tidak Hadir'
  ).length;
  const attendancePct =
    records.length > 0 ? Math.round((totalHadir / records.length) * 100) : 0;

  const handleAddFromMaster = () => {
    if (!selectedMeetingId || !selectedDosen) {
      showToast('Pilih dosen dari Master Data terlebih dahulu.', 'error');
      return;
    }
    if (existingNamesSet.has(selectedDosen.nama.trim().toLowerCase())) {
      showToast(`${selectedDosen.nama} sudah ada di daftar hadir.`, 'info');
      return;
    }
    const roleLabel = selectedDosen.prodi
      ? `${selectedDosen.jabatan} (${selectedDosen.prodi})`
      : selectedDosen.jabatan;
    addParticipant(selectedMeetingId, selectedDosen.nama, roleLabel);
    showToast(`${selectedDosen.nama} ditambahkan.`, 'success');
    setSelectedDosenId('');
    setDosenSearch('');
    setDosenDropdownOpen(false);
  };

  const handleAddParticipant = () => {
    if (!nama.trim() || !selectedMeetingId) return;
    addParticipant(selectedMeetingId, nama.trim(), jabatan.trim() || 'Peserta');
    showToast(`${nama.trim()} ditambahkan.`, 'success');
    setNama('');
    setJabatan('');
  };

  return (
    <ScrollView contentContainerStyle={styles.content}>
      <MeetingDropdownPicker
        invitations={invitations}
        selectedMeetingId={selectedMeetingId}
        onSelect={setSelectedMeetingId}
      />

      <Card style={styles.progressCard}>
        <View style={styles.progressHeader}>
          <Text style={styles.progressTitle}>Persentase Kehadiran</Text>
          <Text style={styles.progressPct}>{attendancePct}%</Text>
        </View>
        <View style={styles.progressTrack}>
          <View
            style={[styles.progressFill, { width: `${attendancePct}%` }]}
          />
        </View>
        <View style={styles.statsRow}>
          <View style={styles.statBox}>
            <Text style={[styles.statNum, { color: colors.success }]}>
              {totalHadir}
            </Text>
            <Text style={styles.statLabel}>Hadir</Text>
          </View>
          <View style={styles.statDivider} />
          <View style={styles.statBox}>
            <Text style={[styles.statNum, { color: colors.warning }]}>
              {totalIzin}
            </Text>
            <Text style={styles.statLabel}>Izin</Text>
          </View>
          <View style={styles.statDivider} />
          <View style={styles.statBox}>
            <Text style={[styles.statNum, { color: colors.textSecondary }]}>
              {totalBelum}
            </Text>
            <Text style={styles.statLabel}>Lainnya</Text>
          </View>
        </View>
      </Card>

      <Card style={styles.addCard}>
        <Text style={styles.cardTitle}>Tambah Peserta Rapat</Text>

        {/* 2-Option Segmented Toggle */}
        <View style={styles.modeToggle}>
          <TouchableOpacity
            style={[
              styles.modeBtn,
              addMode === 'master' && styles.modeBtnActive,
            ]}
            onPress={() => setAddMode('master')}
            activeOpacity={0.8}
          >
            <Ionicons
              name="id-card-outline"
              size={15}
              color={addMode === 'master' ? '#fff' : colors.textSecondary}
            />
            <Text
              style={[
                styles.modeBtnText,
                addMode === 'master' && styles.modeBtnTextActive,
              ]}
            >
              Master Data
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[
              styles.modeBtn,
              addMode === 'manual' && styles.modeBtnActive,
            ]}
            onPress={() => setAddMode('manual')}
            activeOpacity={0.8}
          >
            <Ionicons
              name="create-outline"
              size={15}
              color={addMode === 'manual' ? '#fff' : colors.textSecondary}
            />
            <Text
              style={[
                styles.modeBtnText,
                addMode === 'manual' && styles.modeBtnTextActive,
              ]}
            >
              Input Manual
            </Text>
          </TouchableOpacity>
        </View>

        {addMode === 'master' ? (
          <View style={{ gap: spacing.sm }}>
            {dosenList.length === 0 ? (
              <View style={styles.masterEmptyBox}>
                <Ionicons
                  name="information-circle-outline"
                  size={18}
                  color={colors.primary}
                />
                <Text style={styles.masterEmptyText}>
                  Data dosen di Master Data masih kosong. Silakan isi lewat menu{' '}
                  <Text style={{ fontWeight: '700' }}>Modul → Master Data</Text>{' '}
                  atau gunakan tab <Text style={{ fontWeight: '700' }}>Input Manual</Text>.
                </Text>
              </View>
            ) : (
              <>
                <TouchableOpacity
                  style={[
                    styles.dropdownTrigger,
                    dosenDropdownOpen && styles.dropdownTriggerOpen,
                  ]}
                  onPress={() => setDosenDropdownOpen((prev) => !prev)}
                  activeOpacity={0.8}
                >
                  <View style={{ flex: 1 }}>
                    <Text
                      style={[
                        styles.dropdownTriggerTitle,
                        !selectedDosen && { color: colors.textMuted },
                      ]}
                      numberOfLines={1}
                    >
                      {selectedDosen
                        ? selectedDosen.nama
                        : 'Pilih dosen dari Master Data...'}
                    </Text>
                    {selectedDosen ? (
                      <Text style={styles.dropdownTriggerMeta} numberOfLines={1}>
                        {selectedDosen.jabatan}
                        {selectedDosen.prodi ? ` • ${selectedDosen.prodi}` : ''}
                      </Text>
                    ) : null}
                  </View>
                  <Ionicons
                    name={dosenDropdownOpen ? 'chevron-up' : 'chevron-down'}
                    size={18}
                    color={colors.textSecondary}
                  />
                </TouchableOpacity>

                {dosenDropdownOpen ? (
                  <View style={styles.dropdownPanel}>
                    <View style={styles.dropdownSearchRow}>
                      <Ionicons
                        name="search"
                        size={15}
                        color={colors.textMuted}
                      />
                      <TextInput
                        placeholder="Cari nama / jabatan / prodi..."
                        placeholderTextColor={colors.textMuted}
                        value={dosenSearch}
                        onChangeText={setDosenSearch}
                        style={styles.dropdownSearchInput}
                      />
                    </View>
                    <ScrollView
                      style={{ maxHeight: 200 }}
                      nestedScrollEnabled
                      keyboardShouldPersistTaps="handled"
                    >
                      {filteredDosen.length === 0 ? (
                        <Text style={styles.dropdownNoMatch}>
                          Tidak ada hasil yang cocok.
                        </Text>
                      ) : (
                        filteredDosen.map((d, idx) => {
                          const active = d.id === selectedDosenId;
                          const alreadyAdded = existingNamesSet.has(
                            d.nama.trim().toLowerCase()
                          );
                          return (
                            <TouchableOpacity
                              key={d.id}
                              style={[
                                styles.dropdownOption,
                                idx < filteredDosen.length - 1 &&
                                  styles.dropdownOptionBorder,
                                active && styles.dropdownOptionActive,
                              ]}
                              onPress={() => {
                                setSelectedDosenId(d.id);
                                setDosenDropdownOpen(false);
                              }}
                            >
                              <View style={{ flex: 1 }}>
                                <Text
                                  style={[
                                    styles.dropdownOptionTitle,
                                    active && { color: colors.primary },
                                  ]}
                                  numberOfLines={1}
                                >
                                  {d.nama}
                                </Text>
                                <Text
                                  style={styles.dropdownOptionMeta}
                                  numberOfLines={1}
                                >
                                  {d.jabatan}
                                  {d.prodi ? ` • ${d.prodi}` : ''}
                                </Text>
                              </View>
                              {alreadyAdded ? (
                                <View style={styles.addedBadge}>
                                  <Text style={styles.addedBadgeText}>
                                    Sudah Ada
                                  </Text>
                                </View>
                              ) : active ? (
                                <Ionicons
                                  name="checkmark-circle"
                                  size={18}
                                  color={colors.primary}
                                />
                              ) : null}
                            </TouchableOpacity>
                          );
                        })
                      )}
                    </ScrollView>
                  </View>
                ) : null}

                <TouchableOpacity
                  style={[
                    styles.addBtn,
                    !selectedDosen && { opacity: 0.6 },
                  ]}
                  onPress={handleAddFromMaster}
                >
                  <Text style={styles.addBtnText}>
                    Tambahkan ke Daftar Hadir
                  </Text>
                </TouchableOpacity>
              </>
            )}
          </View>
        ) : (
          <View style={{ gap: spacing.sm }}>
            <View style={styles.addRow}>
              <TextInput
                placeholder="Nama Lengkap"
                placeholderTextColor={colors.textMuted}
                value={nama}
                onChangeText={setNama}
                style={[styles.input, { flex: 1 }]}
              />
              <TextInput
                placeholder="Jabatan"
                placeholderTextColor={colors.textMuted}
                value={jabatan}
                onChangeText={setJabatan}
                style={[styles.input, { flex: 1 }]}
              />
            </View>
            {jabatanList.length > 0 ? (
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.jabQuickRow}
              >
                {jabatanList.map((jab) => {
                  const active = jabatan === jab.nama;
                  return (
                    <TouchableOpacity
                      key={jab.id}
                      style={[
                        styles.jabChip,
                        active && styles.jabChipActive,
                      ]}
                      onPress={() => setJabatan(jab.nama)}
                    >
                      <Text
                        style={[
                          styles.jabChipText,
                          active && styles.jabChipTextActive,
                        ]}
                      >
                        {jab.nama}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>
            ) : null}
            <TouchableOpacity
              style={styles.addBtn}
              onPress={handleAddParticipant}
            >
              <Text style={styles.addBtnText}>Tambahkan ke Daftar Hadir</Text>
            </TouchableOpacity>
          </View>
        )}
      </Card>

      {paginatedRecords.map((rec) => (
        <Card key={rec.id} style={styles.personCard}>
          <View style={styles.personHeader}>
            <View style={styles.avatarCircle}>
              <Text style={styles.avatarText}>{getInitials(rec.nama)}</Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.personName}>{rec.nama}</Text>
              <Text style={styles.personRole}>{rec.jabatan}</Text>
              {rec.waktuCheckIn ? (
                <Text style={styles.checkInTime}>
                  Check-in: {rec.waktuCheckIn}
                </Text>
              ) : null}
            </View>
            <StatusBadge label={rec.status} tone={statusTone[rec.status]} />
          </View>

          <View style={styles.statusButtons}>
            {statusOptions.map((st) => {
              const selected = rec.status === st;
              return (
                <TouchableOpacity
                  key={st}
                  onPress={() => updateAttendanceStatus(rec.id, st)}
                  style={[styles.statusBtn, selected && styles.statusBtnActive]}
                >
                  <Text
                    style={[
                      styles.statusBtnText,
                      selected && styles.statusBtnTextActive,
                    ]}
                  >
                    {st}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </Card>
      ))}
      {records.length > 0 ? (
        <PaginationBar
          currentPage={safePage}
          totalItems={records.length}
          pageSize={PAGE_SIZE}
          onPageChange={setPage}
        />
      ) : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { padding: spacing.lg, gap: spacing.md, paddingBottom: 32 },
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
  progressCard: { gap: spacing.sm },
  progressHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  progressTitle: { fontSize: 13, fontWeight: '700', color: colors.textPrimary },
  progressPct: { fontSize: 16, fontWeight: '800', color: colors.success },
  progressTrack: {
    height: 8,
    borderRadius: radius.full,
    backgroundColor: colors.background,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: radius.full,
    backgroundColor: colors.success,
  },
  statsRow: { flexDirection: 'row', alignItems: 'center', paddingTop: 4 },
  statBox: { flex: 1, alignItems: 'center' },
  statDivider: { width: 1, height: 28, backgroundColor: colors.border },
  statNum: { fontSize: 20, fontWeight: '800' },
  statLabel: { fontSize: 11, color: colors.textSecondary, marginTop: 2 },
  addCard: { gap: spacing.sm },
  cardTitle: { fontSize: 14, fontWeight: '700', color: colors.textPrimary },
  modeToggle: {
    flexDirection: 'row',
    backgroundColor: colors.background,
    borderRadius: radius.sm,
    padding: 3,
    gap: 4,
    borderWidth: 1,
    borderColor: colors.border,
  },
  modeBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 8,
    borderRadius: radius.sm - 2,
  },
  modeBtnActive: {
    backgroundColor: colors.primary,
  },
  modeBtnText: {
    fontSize: 12.5,
    fontWeight: '600',
    color: colors.textSecondary,
  },
  modeBtnTextActive: {
    color: '#fff',
    fontWeight: '700',
  },
  masterEmptyBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.xs,
    backgroundColor: colors.primaryLight,
    borderRadius: radius.sm,
    padding: spacing.md,
  },
  masterEmptyText: {
    flex: 1,
    fontSize: 12,
    color: colors.primary,
    lineHeight: 17,
  },
  dropdownTrigger: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: 10,
    backgroundColor: colors.background,
  },
  dropdownTriggerOpen: {
    borderColor: colors.primary,
  },
  dropdownTriggerTitle: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.textPrimary,
  },
  dropdownTriggerMeta: {
    fontSize: 11,
    color: colors.textSecondary,
    marginTop: 1,
  },
  dropdownPanel: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.sm,
    backgroundColor: colors.surface,
    overflow: 'hidden',
  },
  dropdownSearchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: spacing.sm,
    paddingVertical: 6,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    backgroundColor: colors.background,
  },
  dropdownSearchInput: {
    flex: 1,
    fontSize: 12.5,
    color: colors.textPrimary,
    paddingVertical: 2,
  },
  dropdownNoMatch: {
    fontSize: 12,
    color: colors.textSecondary,
    textAlign: 'center',
    paddingVertical: spacing.md,
  },
  dropdownOption: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: 9,
  },
  dropdownOptionBorder: {
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  dropdownOptionActive: {
    backgroundColor: colors.primaryLight,
  },
  dropdownOptionTitle: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.textPrimary,
  },
  dropdownOptionMeta: {
    fontSize: 11,
    color: colors.textSecondary,
    marginTop: 1,
  },
  addedBadge: {
    backgroundColor: colors.background,
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: radius.full,
    borderWidth: 1,
    borderColor: colors.border,
  },
  addedBadgeText: {
    fontSize: 10,
    fontWeight: '600',
    color: colors.textSecondary,
  },
  jabQuickRow: {
    gap: 6,
    paddingVertical: 2,
  },
  jabChip: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: radius.full,
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
  },
  jabChipActive: {
    backgroundColor: colors.primaryLight,
    borderColor: colors.primary,
  },
  jabChipText: {
    fontSize: 11.5,
    fontWeight: '600',
    color: colors.textSecondary,
  },
  jabChipTextActive: {
    color: colors.primary,
  },
  addRow: { flexDirection: 'row', gap: spacing.sm },
  input: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: 8,
    fontSize: 13,
    backgroundColor: colors.background,
  },
  addBtn: {
    backgroundColor: colors.secondary,
    paddingVertical: 10,
    borderRadius: radius.sm,
    alignItems: 'center',
  },
  addBtnText: { color: '#fff', fontSize: 13, fontWeight: '600' },
  personCard: { gap: spacing.sm },
  personHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: spacing.sm,
  },
  avatarCircle: {
    width: 40,
    height: 40,
    borderRadius: radius.full,
    backgroundColor: colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: { fontSize: 13, fontWeight: '800', color: colors.primary },
  personName: { fontSize: 14, fontWeight: '700', color: colors.textPrimary },
  personRole: { fontSize: 12, color: colors.textSecondary, marginTop: 1 },
  checkInTime: { fontSize: 11, color: colors.success, marginTop: 3 },
  statusButtons: { flexDirection: 'row', gap: spacing.xs },
  statusBtn: {
    flex: 1,
    paddingVertical: 7,
    borderRadius: radius.sm,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    backgroundColor: colors.background,
  },
  statusBtnActive: {
    backgroundColor: colors.primaryLight,
    borderColor: colors.primary,
  },
  statusBtnText: { fontSize: 12, fontWeight: '600', color: colors.textSecondary },
  statusBtnTextActive: { color: colors.primary },
});
