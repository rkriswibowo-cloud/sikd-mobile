import React, { useState } from 'react';
import {
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, radius, spacing } from '../../../core/theme';
import type { MeetingInvitation } from '../types';

interface MeetingDropdownPickerProps {
  invitations: MeetingInvitation[];
  selectedMeetingId: string;
  onSelect: (meetingId: string) => void;
  label?: string;
}

export function MeetingDropdownPicker({
  invitations,
  selectedMeetingId,
  onSelect,
  label = 'Pilih Rapat',
}: MeetingDropdownPickerProps) {
  const [open, setOpen] = useState(false);

  const selectedMeeting = invitations.find(
    (inv) => inv.id === selectedMeetingId
  );

  return (
    <View style={styles.container}>
      <Text style={styles.label}>{label}</Text>

      <TouchableOpacity
        style={[styles.trigger, open && styles.triggerOpen]}
        onPress={() => setOpen((prev) => !prev)}
        activeOpacity={0.8}
        accessibilityRole="button"
        accessibilityLabel={`${label}: ${selectedMeeting?.judul ?? 'Pilih salah satu rapat'}`}
      >
        <View style={styles.triggerIconWrap}>
          <Ionicons name="calendar-outline" size={18} color={colors.primary} />
        </View>
        <View style={styles.triggerTextWrap}>
          <Text style={styles.triggerTitle} numberOfLines={1}>
            {selectedMeeting?.judul ??
              (invitations.length === 0
                ? 'Belum ada undangan rapat'
                : 'Pilih salah satu rapat')}
          </Text>
          {selectedMeeting ? (
            <Text style={styles.triggerMeta} numberOfLines={1}>
              {selectedMeeting.tanggal} • {selectedMeeting.waktu} •{' '}
              {selectedMeeting.status}
            </Text>
          ) : null}
        </View>
        <Ionicons
          name={open ? 'chevron-up' : 'chevron-down'}
          size={18}
          color={colors.textSecondary}
        />
      </TouchableOpacity>

      {open ? (
        <View style={styles.dropdownPanel}>
          {invitations.length === 0 ? (
            <View style={styles.emptyWrap}>
              <Text style={styles.emptyText}>
                Belum ada data undangan rapat.
              </Text>
            </View>
          ) : (
            <ScrollView
              style={styles.optionsScroll}
              nestedScrollEnabled
              showsVerticalScrollIndicator={false}
            >
              {invitations.map((inv, idx) => {
                const active = inv.id === selectedMeetingId;
                return (
                  <TouchableOpacity
                    key={inv.id}
                    style={[
                      styles.optionItem,
                      idx < invitations.length - 1 && styles.optionBorder,
                      active && styles.optionItemActive,
                    ]}
                    onPress={() => {
                      onSelect(inv.id);
                      setOpen(false);
                    }}
                    activeOpacity={0.75}
                  >
                    <View style={styles.optionTextWrap}>
                      <Text
                        style={[
                          styles.optionTitle,
                          active && styles.optionTitleActive,
                        ]}
                        numberOfLines={2}
                      >
                        {inv.judul}
                      </Text>
                      <Text style={styles.optionMeta} numberOfLines={1}>
                        {inv.tanggal} • {inv.lokasi} • {inv.status}
                      </Text>
                    </View>
                    {active ? (
                      <Ionicons
                        name="checkmark-circle"
                        size={20}
                        color={colors.primary}
                      />
                    ) : null}
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          )}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: 6,
  },
  label: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.textSecondary,
  },
  trigger: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: 11,
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 4,
    elevation: 1,
  },
  triggerOpen: {
    borderColor: colors.primary,
  },
  triggerIconWrap: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  triggerTextWrap: {
    flex: 1,
    gap: 1,
  },
  triggerTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  triggerMeta: {
    fontSize: 11.5,
    color: colors.textSecondary,
  },
  dropdownPanel: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    overflow: 'hidden',
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 4,
  },
  optionsScroll: {
    maxHeight: 240,
  },
  optionItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: 11,
    backgroundColor: colors.surface,
  },
  optionBorder: {
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  optionItemActive: {
    backgroundColor: colors.primaryLight,
  },
  optionTextWrap: {
    flex: 1,
    gap: 2,
  },
  optionTitle: {
    fontSize: 13.5,
    fontWeight: '600',
    color: colors.textPrimary,
    lineHeight: 18,
  },
  optionTitleActive: {
    fontWeight: '700',
    color: colors.primary,
  },
  optionMeta: {
    fontSize: 11,
    color: colors.textSecondary,
  },
  emptyWrap: {
    padding: spacing.md,
    alignItems: 'center',
  },
  emptyText: {
    fontSize: 12.5,
    color: colors.textSecondary,
  },
});
