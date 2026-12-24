import React, { useMemo, useState } from 'react';
import {
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, radius, spacing } from '../theme';

const MONTHS_SHORT_ID = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'Mei',
  'Jun',
  'Jul',
  'Agu',
  'Sep',
  'Okt',
  'Nov',
  'Des',
];

const MONTHS_FULL_ID = [
  'Januari',
  'Februari',
  'Maret',
  'April',
  'Mei',
  'Juni',
  'Juli',
  'Agustus',
  'September',
  'Oktober',
  'November',
  'Desember',
];

const WEEKDAYS_ID = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];

const HOURS = Array.from({ length: 24 }, (_, i) => String(i).padStart(2, '0'));
const MINUTES = ['00', '15', '30', '45'];

export function formatIndonesianDate(date: Date): string {
  const d = String(date.getDate()).padStart(2, '0');
  const m = MONTHS_SHORT_ID[date.getMonth()];
  const y = date.getFullYear();
  return `${d} ${m} ${y}`;
}

export function parseIndonesianDate(value: string): Date {
  const match = value.trim().match(/^(\d{1,2})\s+([A-Za-z]+)\s+(\d{4})$/);
  if (match) {
    const day = parseInt(match[1], 10);
    const monthStr = match[2].toLowerCase();
    const year = parseInt(match[3], 10);
    const monthIdx = MONTHS_SHORT_ID.findIndex(
      (m) => m.toLowerCase() === monthStr.slice(0, 3)
    );
    if (monthIdx >= 0 && day >= 1 && day <= 31) {
      return new Date(year, monthIdx, day);
    }
  }
  return new Date();
}

function parseTimeRange(value: string): {
  startH: string;
  startM: string;
  endH: string;
  endM: string;
} {
  const matches = value.match(/(\d{1,2}):(\d{2})/g);
  if (matches && matches.length >= 2) {
    const [sh, sm] = matches[0].split(':');
    const [eh, em] = matches[1].split(':');
    return {
      startH: sh.padStart(2, '0'),
      startM: MINUTES.includes(sm) ? sm : '00',
      endH: eh.padStart(2, '0'),
      endM: MINUTES.includes(em) ? em : '00',
    };
  }
  if (matches && matches.length === 1) {
    const [sh, sm] = matches[0].split(':');
    const endHourNum = (parseInt(sh, 10) + 2) % 24;
    return {
      startH: sh.padStart(2, '0'),
      startM: MINUTES.includes(sm) ? sm : '00',
      endH: String(endHourNum).padStart(2, '0'),
      endM: MINUTES.includes(sm) ? sm : '00',
    };
  }
  return { startH: '09', startM: '00', endH: '11', endM: '00' };
}

interface DatePickerFieldProps {
  value: string;
  placeholder?: string;
  onChange: (formattedDate: string) => void;
}

export function DatePickerField({
  value,
  placeholder = 'Pilih Tanggal',
  onChange,
}: DatePickerFieldProps) {
  const [visible, setVisible] = useState(false);
  const initialDate = useMemo(() => parseIndonesianDate(value), [value]);
  const [viewYear, setViewYear] = useState(initialDate.getFullYear());
  const [viewMonth, setViewMonth] = useState(initialDate.getMonth());
  const [selected, setSelected] = useState<Date>(initialDate);

  const openModal = () => {
    const parsed = parseIndonesianDate(value);
    setSelected(parsed);
    setViewYear(parsed.getFullYear());
    setViewMonth(parsed.getMonth());
    setVisible(true);
  };

  const today = useMemo(() => new Date(), []);

  const calendarCells = useMemo(() => {
    const firstDay = new Date(viewYear, viewMonth, 1).getDay();
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
    const cells: Array<number | null> = [];
    for (let i = 0; i < firstDay; i++) cells.push(null);
    for (let d = 1; d <= daysInMonth; d++) cells.push(d);
    while (cells.length % 7 !== 0) cells.push(null);
    return cells;
  }, [viewYear, viewMonth]);

  const goPrevMonth = () => {
    if (viewMonth === 0) {
      setViewMonth(11);
      setViewYear((y) => y - 1);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const goNextMonth = () => {
    if (viewMonth === 11) {
      setViewMonth(0);
      setViewYear((y) => y + 1);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const handleConfirm = () => {
    onChange(formatIndonesianDate(selected));
    setVisible(false);
  };

  const handleSelectToday = () => {
    const now = new Date();
    setSelected(now);
    setViewYear(now.getFullYear());
    setViewMonth(now.getMonth());
  };

  return (
    <>
      <TouchableOpacity
        style={styles.fieldBtn}
        onPress={openModal}
        activeOpacity={0.75}
      >
        <Ionicons
          name="calendar-outline"
          size={17}
          color={value ? colors.primary : colors.textMuted}
        />
        <Text
          style={[styles.fieldText, !value && styles.placeholderText]}
          numberOfLines={1}
        >
          {value || placeholder}
        </Text>
      </TouchableOpacity>

      <Modal
        visible={visible}
        transparent
        animationType="fade"
        onRequestClose={() => setVisible(false)}
      >
        <View style={styles.backdrop}>
          <View style={styles.dialog}>
            <View style={styles.dialogHeader}>
              <Text style={styles.dialogTitle}>Pilih Tanggal Rapat</Text>
              <TouchableOpacity onPress={() => setVisible(false)}>
                <Ionicons name="close" size={22} color={colors.textSecondary} />
              </TouchableOpacity>
            </View>

            {/* Month Navigation */}
            <View style={styles.monthBar}>
              <TouchableOpacity style={styles.navIconBtn} onPress={goPrevMonth}>
                <Ionicons name="chevron-back" size={18} color={colors.primary} />
              </TouchableOpacity>
              <Text style={styles.monthTitle}>
                {MONTHS_FULL_ID[viewMonth]} {viewYear}
              </Text>
              <TouchableOpacity style={styles.navIconBtn} onPress={goNextMonth}>
                <Ionicons
                  name="chevron-forward"
                  size={18}
                  color={colors.primary}
                />
              </TouchableOpacity>
            </View>

            {/* Weekday Header */}
            <View style={styles.weekRow}>
              {WEEKDAYS_ID.map((w) => (
                <Text key={w} style={styles.weekLabel}>
                  {w}
                </Text>
              ))}
            </View>

            {/* Day Grid (explicit 7-column rows for pixel-perfect alignment) */}
            <View style={styles.daysGrid}>
              {Array.from(
                { length: Math.ceil(calendarCells.length / 7) },
                (_, rowIdx) => (
                  <View key={`row-${rowIdx}`} style={styles.calendarRow}>
                    {calendarCells
                      .slice(rowIdx * 7, rowIdx * 7 + 7)
                      .map((day, colIdx) => {
                        if (day === null) {
                          return (
                            <View
                              key={`empty-${rowIdx}-${colIdx}`}
                              style={styles.dayCell}
                            />
                          );
                        }
                        const isSelected =
                          selected.getFullYear() === viewYear &&
                          selected.getMonth() === viewMonth &&
                          selected.getDate() === day;
                        const isToday =
                          today.getFullYear() === viewYear &&
                          today.getMonth() === viewMonth &&
                          today.getDate() === day;

                        return (
                          <TouchableOpacity
                            key={`d-${day}`}
                            style={styles.dayCell}
                            activeOpacity={0.7}
                            onPress={() =>
                              setSelected(new Date(viewYear, viewMonth, day))
                            }
                          >
                            <View
                              style={[
                                styles.dayCircle,
                                isToday && !isSelected && styles.dayToday,
                                isSelected && styles.daySelected,
                              ]}
                            >
                              <Text
                                style={[
                                  styles.dayText,
                                  isToday && !isSelected && styles.dayTodayText,
                                  isSelected && styles.daySelectedText,
                                ]}
                              >
                                {day}
                              </Text>
                            </View>
                          </TouchableOpacity>
                        );
                      })}
                  </View>
                )
              )}
            </View>

            {/* Footer */}
            <View style={styles.footerRow}>
              <TouchableOpacity
                style={styles.todayBtn}
                onPress={handleSelectToday}
              >
                <Text style={styles.todayBtnText}>Hari Ini</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.confirmBtn}
                onPress={handleConfirm}
              >
                <Text style={styles.confirmBtnText}>
                  Pilih ({formatIndonesianDate(selected)})
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </>
  );
}

interface TimeRangePickerFieldProps {
  value: string;
  placeholder?: string;
  onChange: (formattedTimeRange: string) => void;
}

export function TimeRangePickerField({
  value,
  placeholder = 'Pilih Waktu',
  onChange,
}: TimeRangePickerFieldProps) {
  const [visible, setVisible] = useState(false);
  const [startH, setStartH] = useState('09');
  const [startM, setStartM] = useState('00');
  const [endH, setEndH] = useState('11');
  const [endM, setEndM] = useState('00');
  const [activeSide, setActiveSide] = useState<'start' | 'end'>('start');

  const openModal = () => {
    const parsed = parseTimeRange(value);
    setStartH(parsed.startH);
    setStartM(parsed.startM);
    setEndH(parsed.endH);
    setEndM(parsed.endM);
    setActiveSide('start');
    setVisible(true);
  };

  const currentH = activeSide === 'start' ? startH : endH;
  const currentM = activeSide === 'start' ? startM : endM;

  const setHour = (h: string) => {
    if (activeSide === 'start') {
      setStartH(h);
    } else {
      setEndH(h);
    }
  };

  const setMinute = (m: string) => {
    if (activeSide === 'start') {
      setStartM(m);
    } else {
      setEndM(m);
    }
  };

  const formattedPreview = `${startH}:${startM} - ${endH}:${endM} WIB`;

  const handleConfirm = () => {
    onChange(formattedPreview);
    setVisible(false);
  };

  return (
    <>
      <TouchableOpacity
        style={styles.fieldBtn}
        onPress={openModal}
        activeOpacity={0.75}
      >
        <Ionicons
          name="time-outline"
          size={17}
          color={value ? colors.primary : colors.textMuted}
        />
        <Text
          style={[styles.fieldText, !value && styles.placeholderText]}
          numberOfLines={1}
        >
          {value || placeholder}
        </Text>
      </TouchableOpacity>

      <Modal
        visible={visible}
        transparent
        animationType="fade"
        onRequestClose={() => setVisible(false)}
      >
        <View style={styles.backdrop}>
          <View style={styles.dialog}>
            <View style={styles.dialogHeader}>
              <Text style={styles.dialogTitle}>Pilih Waktu Rapat</Text>
              <TouchableOpacity onPress={() => setVisible(false)}>
                <Ionicons name="close" size={22} color={colors.textSecondary} />
              </TouchableOpacity>
            </View>

            {/* Start / End Selector Tabs */}
            <View style={styles.timeTabs}>
              <TouchableOpacity
                style={[
                  styles.timeTab,
                  activeSide === 'start' && styles.timeTabActive,
                ]}
                onPress={() => setActiveSide('start')}
              >
                <Text
                  style={[
                    styles.timeTabLabel,
                    activeSide === 'start' && styles.timeTabLabelActive,
                  ]}
                >
                  MULAI
                </Text>
                <Text
                  style={[
                    styles.timeTabValue,
                    activeSide === 'start' && styles.timeTabValueActive,
                  ]}
                >
                  {startH}:{startM}
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[
                  styles.timeTab,
                  activeSide === 'end' && styles.timeTabActive,
                ]}
                onPress={() => setActiveSide('end')}
              >
                <Text
                  style={[
                    styles.timeTabLabel,
                    activeSide === 'end' && styles.timeTabLabelActive,
                  ]}
                >
                  SELESAI
                </Text>
                <Text
                  style={[
                    styles.timeTabValue,
                    activeSide === 'end' && styles.timeTabValueActive,
                  ]}
                >
                  {endH}:{endM}
                </Text>
              </TouchableOpacity>
            </View>

            <Text style={styles.pickerLabel}>
              Pilih Jam ({activeSide === 'start' ? 'Mulai' : 'Selesai'})
            </Text>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.chipRow}
            >
              {HOURS.map((h) => {
                const active = currentH === h;
                return (
                  <TouchableOpacity
                    key={h}
                    style={[styles.numChip, active && styles.numChipActive]}
                    onPress={() => setHour(h)}
                  >
                    <Text
                      style={[
                        styles.numChipText,
                        active && styles.numChipTextActive,
                      ]}
                    >
                      {h}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>

            <Text style={styles.pickerLabel}>Pilih Menit</Text>
            <View style={styles.minuteRow}>
              {MINUTES.map((m) => {
                const active = currentM === m;
                return (
                  <TouchableOpacity
                    key={m}
                    style={[styles.minChip, active && styles.numChipActive]}
                    onPress={() => setMinute(m)}
                  >
                    <Text
                      style={[
                        styles.numChipText,
                        active && styles.numChipTextActive,
                      ]}
                    >
                      :{m}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            <View style={styles.previewStrip}>
              <Ionicons name="time" size={16} color={colors.secondary} />
              <Text style={styles.previewText}>{formattedPreview}</Text>
            </View>

            <TouchableOpacity style={styles.confirmBtnFull} onPress={handleConfirm}>
              <Text style={styles.confirmBtnText}>Gunakan Waktu Ini</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  fieldBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: 11,
    backgroundColor: colors.background,
  },
  fieldText: {
    flex: 1,
    fontSize: 13,
    fontWeight: '600',
    color: colors.textPrimary,
  },
  placeholderText: {
    fontWeight: '400',
    color: colors.textMuted,
  },
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(8, 22, 51, 0.55)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.lg,
  },
  dialog: {
    width: '100%',
    maxWidth: 380,
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: spacing.lg,
    gap: spacing.md,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.2,
    shadowRadius: 18,
    elevation: 10,
  },
  dialogHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  dialogTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: colors.primary,
  },
  monthBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  navIconBtn: {
    width: 34,
    height: 34,
    borderRadius: radius.sm,
    backgroundColor: colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  monthTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: colors.primary,
  },
  weekRow: {
    flexDirection: 'row',
  },
  weekLabel: {
    flex: 1,
    textAlign: 'center',
    fontSize: 11,
    fontWeight: '700',
    color: colors.textMuted,
  },
  daysGrid: {
    gap: 4,
  },
  calendarRow: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 44,
  },
  dayCell: {
    flex: 1,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dayCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dayToday: {
    backgroundColor: colors.primaryLight,
    borderWidth: 1.5,
    borderColor: '#BFD4F2',
  },
  daySelected: {
    backgroundColor: colors.secondary,
  },
  dayText: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.textPrimary,
    textAlign: 'center',
  },
  dayTodayText: {
    color: colors.primary,
    fontWeight: '800',
  },
  daySelectedText: {
    color: '#FFFFFF',
    fontWeight: '800',
  },
  footerRow: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginTop: spacing.xs,
  },
  todayBtn: {
    paddingHorizontal: spacing.md,
    paddingVertical: 11,
    borderRadius: radius.sm,
    backgroundColor: colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  todayBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.primary,
  },
  confirmBtn: {
    flex: 1,
    paddingVertical: 11,
    borderRadius: radius.sm,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  confirmBtnFull: {
    paddingVertical: 12,
    borderRadius: radius.sm,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  confirmBtnText: {
    fontSize: 13,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  timeTabs: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  timeTab: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: radius.sm,
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    gap: 2,
  },
  timeTabActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  timeTabLabel: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.6,
    color: colors.textMuted,
  },
  timeTabLabelActive: {
    color: '#CBD5E1',
  },
  timeTabValue: {
    fontSize: 18,
    fontWeight: '800',
    color: colors.primary,
  },
  timeTabValueActive: {
    color: '#FFFFFF',
  },
  pickerLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.textSecondary,
    marginBottom: -6,
  },
  chipRow: {
    gap: 6,
    paddingVertical: 2,
  },
  numChip: {
    width: 44,
    height: 40,
    borderRadius: radius.sm,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.background,
    alignItems: 'center',
    justifyContent: 'center',
  },
  minuteRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  minChip: {
    flex: 1,
    height: 42,
    borderRadius: radius.sm,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.background,
    alignItems: 'center',
    justifyContent: 'center',
  },
  numChipActive: {
    backgroundColor: colors.secondary,
    borderColor: colors.secondary,
  },
  numChipText: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.primary,
  },
  numChipTextActive: {
    color: '#FFFFFF',
  },
  previewStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: colors.secondaryLight,
    paddingVertical: 9,
    borderRadius: radius.sm,
  },
  previewText: {
    fontSize: 14,
    fontWeight: '800',
    color: colors.primary,
  },
});
