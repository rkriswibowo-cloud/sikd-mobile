import React, { useState } from 'react';
import {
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
import { StatusBadge, type BadgeTone } from '../../../core/components/StatusBadge';
import { colors, radius, spacing } from '../../../core/theme';
import { useManajemenRapat } from '../store';
import type { MeetingStatus } from '../types';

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
  const { invitations, addInvitation, updateInvitationStatus } = useManajemenRapat();
  const [filter, setFilter] = useState<'Semua' | MeetingStatus>('Semua');
  const [modalVisible, setModalVisible] = useState(false);

  const [judul, setJudul] = useState('');
  const [nomorSurat, setNomorSurat] = useState('');
  const [tanggal, setTanggal] = useState('');
  const [waktu, setWaktu] = useState('');
  const [lokasi, setLokasi] = useState('');
  const [pimpinanRapat, setPimpinanRapat] = useState('');
  const [agenda, setAgenda] = useState('');

  const filtered =
    filter === 'Semua'
      ? invitations
      : invitations.filter((item) => item.status === filter);

  const handleCreate = () => {
    if (!judul.trim()) return;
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
    });
    setJudul('');
    setNomorSurat('');
    setTanggal('');
    setWaktu('');
    setLokasi('');
    setPimpinanRapat('');
    setAgenda('');
    setModalVisible(false);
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
                  <Text style={[styles.filterText, active && styles.filterTextActive]}>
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
                <Ionicons name="calendar-outline" size={15} color={colors.textSecondary} />
                <Text style={styles.metaText}>
                  {item.tanggal} • {item.waktu}
                </Text>
              </View>
              <View style={styles.metaRow}>
                <Ionicons name="location-outline" size={15} color={colors.textSecondary} />
                <Text style={styles.metaText}>{item.lokasi}</Text>
              </View>
              <View style={styles.metaRow}>
                <Ionicons name="person-outline" size={15} color={colors.textSecondary} />
                <Text style={styles.metaText}>{item.pimpinanRapat}</Text>
              </View>
            </View>

            <View style={styles.cardFooter}>
              <Text style={styles.invitedCount}>
                {item.jumlahUndangan} peserta diundang
              </Text>
              <View style={styles.actionRow}>
                {item.status === 'Terjadwal' && (
                  <TouchableOpacity
                    style={styles.secondaryBtn}
                    onPress={() => updateInvitationStatus(item.id, 'Berlangsung')}
                  >
                    <Text style={styles.secondaryBtnText}>Mulai Rapat</Text>
                  </TouchableOpacity>
                )}
                {item.status === 'Berlangsung' && (
                  <TouchableOpacity
                    style={styles.primarySmallBtn}
                    onPress={() => updateInvitationStatus(item.id, 'Selesai')}
                  >
                    <Text style={styles.primarySmallBtnText}>Tandai Selesai</Text>
                  </TouchableOpacity>
                )}
              </View>
            </View>
          </Card>
        ))}
      </ScrollView>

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

              <TouchableOpacity style={styles.submitBtn} onPress={handleCreate}>
                <Text style={styles.submitBtnText}>Simpan Undangan</Text>
              </TouchableOpacity>
            </ScrollView>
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
  cardFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: spacing.xs,
    paddingTop: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  invitedCount: { fontSize: 12, color: colors.textMuted },
  actionRow: { flexDirection: 'row', gap: spacing.xs },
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
    maxHeight: '85%',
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
  submitBtn: {
    backgroundColor: colors.primary,
    paddingVertical: 12,
    borderRadius: radius.sm,
    alignItems: 'center',
    marginTop: spacing.sm,
  },
  submitBtnText: { color: '#fff', fontSize: 14, fontWeight: '700' },
});
