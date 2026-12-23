import React, { useState } from 'react';
import {
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Card } from '../../../core/components/Card';
import { StatusBadge, type BadgeTone } from '../../../core/components/StatusBadge';
import { colors, radius, spacing } from '../../../core/theme';
import { useManajemenRapat } from '../store';
import type { AttendanceStatus } from '../types';

const statusTone: Record<AttendanceStatus, BadgeTone> = {
  Hadir: 'success',
  Izin: 'warning',
  'Tidak Hadir': 'danger',
  'Belum Konfirmasi': 'neutral',
};

const statusOptions: AttendanceStatus[] = ['Hadir', 'Izin', 'Tidak Hadir'];

export function DaftarHadirTab() {
  const { invitations, attendance, updateAttendanceStatus, addParticipant } =
    useManajemenRapat();
  const [selectedMeetingId, setSelectedMeetingId] = useState(
    invitations[0]?.id ?? ''
  );
  const [nama, setNama] = useState('');
  const [jabatan, setJabatan] = useState('');

  const records = attendance.filter((r) => r.meetingId === selectedMeetingId);
  const totalHadir = records.filter((r) => r.status === 'Hadir').length;
  const totalIzin = records.filter((r) => r.status === 'Izin').length;
  const totalBelum = records.filter(
    (r) => r.status === 'Belum Konfirmasi' || r.status === 'Tidak Hadir'
  ).length;

  const handleAddParticipant = () => {
    if (!nama.trim() || !selectedMeetingId) return;
    addParticipant(selectedMeetingId, nama.trim(), jabatan.trim() || 'Peserta');
    setNama('');
    setJabatan('');
  };

  return (
    <ScrollView contentContainerStyle={styles.content}>
      <Text style={styles.sectionLabel}>Pilih Rapat</Text>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.meetingPills}
      >
        {invitations.map((inv) => {
          const active = inv.id === selectedMeetingId;
          return (
            <TouchableOpacity
              key={inv.id}
              onPress={() => setSelectedMeetingId(inv.id)}
              style={[styles.pill, active && styles.pillActive]}
            >
              <Text
                style={[styles.pillText, active && styles.pillTextActive]}
                numberOfLines={1}
              >
                {inv.judul}
              </Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      <View style={styles.statsRow}>
        <Card style={styles.statBox}>
          <Text style={[styles.statNum, { color: colors.success }]}>{totalHadir}</Text>
          <Text style={styles.statLabel}>Hadir</Text>
        </Card>
        <Card style={styles.statBox}>
          <Text style={[styles.statNum, { color: colors.warning }]}>{totalIzin}</Text>
          <Text style={styles.statLabel}>Izin</Text>
        </Card>
        <Card style={styles.statBox}>
          <Text style={[styles.statNum, { color: colors.textSecondary }]}>
            {totalBelum}
          </Text>
          <Text style={styles.statLabel}>Lainnya</Text>
        </Card>
      </View>

      <Card style={styles.addCard}>
        <Text style={styles.cardTitle}>Tambah Peserta Rapat</Text>
        <View style={styles.addRow}>
          <TextInput
            placeholder="Nama Lengkap"
            value={nama}
            onChangeText={setNama}
            style={[styles.input, { flex: 1 }]}
          />
          <TextInput
            placeholder="Jabatan"
            value={jabatan}
            onChangeText={setJabatan}
            style={[styles.input, { flex: 1 }]}
          />
        </View>
        <TouchableOpacity style={styles.addBtn} onPress={handleAddParticipant}>
          <Text style={styles.addBtnText}>Tambahkan ke Daftar Hadir</Text>
        </TouchableOpacity>
      </Card>

      {records.map((rec) => (
        <Card key={rec.id} style={styles.personCard}>
          <View style={styles.personHeader}>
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
  statsRow: { flexDirection: 'row', gap: spacing.sm },
  statBox: { flex: 1, alignItems: 'center', paddingVertical: spacing.md },
  statNum: { fontSize: 22, fontWeight: '800' },
  statLabel: { fontSize: 12, color: colors.textSecondary, marginTop: 2 },
  addCard: { gap: spacing.sm },
  cardTitle: { fontSize: 14, fontWeight: '700', color: colors.textPrimary },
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
  personName: { fontSize: 15, fontWeight: '700', color: colors.textPrimary },
  personRole: { fontSize: 12, color: colors.textSecondary, marginTop: 2 },
  checkInTime: { fontSize: 11, color: colors.success, marginTop: 4 },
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
