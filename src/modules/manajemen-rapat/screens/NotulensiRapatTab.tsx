import React, { useEffect, useState } from 'react';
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
import { colors, radius, spacing } from '../../../core/theme';
import { useManajemenRapat } from '../store';

export function NotulensiRapatTab() {
  const { invitations, minutes, toggleActionItem, saveMinutesSummary } =
    useManajemenRapat();
  const [selectedMeetingId, setSelectedMeetingId] = useState(
    invitations.find((i) => i.id === 'rapat-2')?.id ?? invitations[0]?.id ?? ''
  );

  const currentMinutes = minutes.find((m) => m.meetingId === selectedMeetingId);

  const [editing, setEditing] = useState(false);
  const [notulis, setNotulis] = useState('');
  const [ringkasan, setRingkasan] = useState('');
  const [keputusanBaru, setKeputusanBaru] = useState('');

  useEffect(() => {
    setNotulis(currentMinutes?.notulis ?? '');
    setRingkasan(currentMinutes?.ringkasan ?? '');
    setKeputusanBaru('');
    setEditing(false);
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

      {editing || !currentMinutes ? (
        <Card style={styles.formCard}>
          <Text style={styles.cardTitle}>
            {currentMinutes ? 'Perbarui Notulensi Rapat' : 'Buat Notulensi Rapat'}
          </Text>
          <TextInput
            placeholder="Nama Notulis"
            value={notulis}
            onChangeText={setNotulis}
            style={styles.input}
          />
          <TextInput
            placeholder="Ringkasan Pembahasan Rapat *"
            value={ringkasan}
            onChangeText={setRingkasan}
            multiline
            numberOfLines={4}
            style={[styles.input, styles.textArea]}
          />
          <TextInput
            placeholder="Tambah Poin Keputusan Rapat (opsional)"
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
                <Ionicons name="create-outline" size={16} color={colors.primary} />
                <Text style={styles.editBtnText}>Edit</Text>
              </TouchableOpacity>
            </View>
            <Text style={styles.bodyText}>{currentMinutes.ringkasan}</Text>
          </Card>

          <Card style={styles.card}>
            <Text style={styles.cardTitle}>Keputusan Rapat</Text>
            {currentMinutes.keputusan.length === 0 ? (
              <Text style={styles.emptyText}>Belum ada keputusan tercatat.</Text>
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
            <Text style={styles.cardTitle}>Tindak Lanjut (Action Items)</Text>
            {currentMinutes.tindakLanjut.length === 0 ? (
              <Text style={styles.emptyText}>Belum ada tindak lanjut.</Text>
            ) : (
              currentMinutes.tindakLanjut.map((act) => (
                <TouchableOpacity
                  key={act.id}
                  style={styles.actionItem}
                  onPress={() => toggleActionItem(currentMinutes.id, act.id)}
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
              ))
            )}
          </Card>
        </>
      )}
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
  textArea: { minHeight: 90, textAlignVertical: 'top' },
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
    paddingVertical: 10,
    borderRadius: radius.sm,
    backgroundColor: colors.primary,
    alignItems: 'center',
  },
  saveBtnText: { fontSize: 13, fontWeight: '700', color: '#fff' },
});
