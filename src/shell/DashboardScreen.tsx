import React, { useMemo, useState } from 'react';
import {
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Card } from '../core/components/Card';
import { StatusBadge } from '../core/components/StatusBadge';
import type { AppModule } from '../core/moduleTypes';
import { colors, radius, spacing } from '../core/theme';

interface DashboardScreenProps {
  modules: AppModule[];
  onOpenModule: (moduleId: string, subMenuId?: string) => void;
}

const kpiCards = [
  {
    id: 'scheduled',
    label: 'Rapat Terjadwal',
    value: '1',
    sub: 'Minggu ini',
    icon: 'calendar-outline' as const,
    color: colors.primaryBright,
    bg: colors.infoBg,
  },
  {
    id: 'total',
    label: 'Total Rapat',
    value: '3',
    sub: 'Desember 2026',
    icon: 'layers-outline' as const,
    color: colors.secondary,
    bg: colors.secondaryLight,
  },
  {
    id: 'attendance',
    label: 'Kehadiran Rata-rata',
    value: '83%',
    sub: 'Rapat Dekanat',
    icon: 'people-outline' as const,
    color: colors.success,
    bg: colors.successBg,
  },
  {
    id: 'actions',
    label: 'Tindak Lanjut',
    value: '1 / 2',
    sub: 'Notulensi selesai',
    icon: 'checkmark-done-outline' as const,
    color: colors.accentGold,
    bg: colors.accentGoldBg,
  },
];

const upcomingModules = [
  {
    title: 'Capaian IKU Dekan',
    desc: 'Monitoring indikator kinerja utama fakultas',
    icon: 'stats-chart-outline' as const,
  },
  {
    title: 'Disposisi & Surat',
    desc: 'Alur persetujuan surat masuk & keluar',
    icon: 'document-text-outline' as const,
  },
  {
    title: 'Serapan Anggaran',
    desc: 'Realisasi RKAT per program studi',
    icon: 'wallet-outline' as const,
  },
];

export function DashboardScreen({
  modules,
  onOpenModule,
}: DashboardScreenProps) {
  const [query, setQuery] = useState('');

  const filteredModules = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return modules;
    return modules.filter(
      (m) =>
        m.title.toLowerCase().includes(q) ||
        m.subtitle.toLowerCase().includes(q) ||
        m.subMenus?.some((s) => s.label.toLowerCase().includes(q))
    );
  }, [modules, query]);

  return (
    <ScrollView
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      {/* Executive Header */}
      <View style={styles.hero}>
        <View style={styles.heroTopRow}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>AF</Text>
          </View>
          <View style={styles.heroUser}>
            <Text style={styles.heroGreeting}>Selamat Datang, Dekan</Text>
            <Text style={styles.heroFaculty}>
              Prof. Dr. Ahmad Fauzi, M.Si.
            </Text>
          </View>
          <View style={styles.bellBtn}>
            <Ionicons name="notifications-outline" size={20} color="#fff" />
            <View style={styles.bellDot} />
          </View>
        </View>

        <View style={styles.heroDivider} />

        <View style={styles.heroBottom}>
          <View style={{ flex: 1 }}>
            <Text style={styles.appTitle}>SIKD Mobile</Text>
            <Text style={styles.appSubtitle}>
              Sistem Informasi Kinerja Dekan • Arsitektur Modular
            </Text>
          </View>
          <View style={styles.activeBadge}>
            <View style={styles.activeDot} />
            <Text style={styles.activeBadgeText}>{modules.length} Modul Aktif</Text>
          </View>
        </View>
      </View>

      {/* Search Bar */}
      <View style={styles.searchWrap}>
        <Ionicons name="search-outline" size={18} color={colors.textMuted} />
        <TextInput
          placeholder="Cari modul atau sub-menu (mis. undangan, notulensi)..."
          placeholderTextColor={colors.textMuted}
          value={query}
          onChangeText={setQuery}
          style={styles.searchInput}
        />
        {query ? (
          <TouchableOpacity onPress={() => setQuery('')}>
            <Ionicons name="close-circle" size={18} color={colors.textMuted} />
          </TouchableOpacity>
        ) : null}
      </View>

      {/* KPI Ringkasan */}
      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>Ringkasan Kinerja</Text>
        <Text style={styles.sectionHint}>Triwulan IV • 2026</Text>
      </View>

      <View style={styles.kpiGrid}>
        {kpiCards.map((kpi) => (
          <Card key={kpi.id} style={styles.kpiCard}>
            <View style={[styles.kpiIconWrap, { backgroundColor: kpi.bg }]}>
              <Ionicons name={kpi.icon} size={18} color={kpi.color} />
            </View>
            <Text style={styles.kpiValue}>{kpi.value}</Text>
            <Text style={styles.kpiLabel}>{kpi.label}</Text>
            <Text style={styles.kpiSub}>{kpi.sub}</Text>
          </Card>
        ))}
      </View>

      {/* Active Modules */}
      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>
          Menu Utama ({filteredModules.length})
        </Text>
        <Text style={styles.sectionHint}>Ketuk untuk membuka</Text>
      </View>

      {filteredModules.map((mod) => (
        <Card
          key={mod.id}
          style={styles.moduleCard}
          accentColor={mod.accentColor}
        >
          <TouchableOpacity
            style={styles.moduleHeader}
            onPress={() => onOpenModule(mod.id)}
            activeOpacity={0.75}
          >
            <View
              style={[
                styles.moduleIconWrap,
                { backgroundColor: `${mod.accentColor}15` },
              ]}
            >
              <Ionicons name={mod.icon} size={24} color={mod.accentColor} />
            </View>
            <View style={styles.moduleInfo}>
              <View style={styles.moduleTitleRow}>
                <Text style={styles.moduleTitle}>{mod.title}</Text>
                {mod.category ? (
                  <StatusBadge label={mod.category} tone="info" />
                ) : null}
              </View>
              <Text style={styles.moduleSubtitle}>{mod.subtitle}</Text>
            </View>
            <Ionicons
              name="chevron-forward"
              size={20}
              color={colors.textMuted}
            />
          </TouchableOpacity>

          {mod.subMenus && mod.subMenus.length > 0 ? (
            <View style={styles.subMenuGrid}>
              {mod.subMenus.map((sub) => (
                <TouchableOpacity
                  key={sub.id}
                  style={styles.subMenuTile}
                  onPress={() => onOpenModule(mod.id, sub.id)}
                  activeOpacity={0.7}
                >
                  <View
                    style={[
                      styles.subMenuIcon,
                      { backgroundColor: `${mod.accentColor}14` },
                    ]}
                  >
                    <Ionicons
                      name={sub.icon}
                      size={16}
                      color={mod.accentColor}
                    />
                  </View>
                  <Text style={styles.subMenuLabel} numberOfLines={1}>
                    {sub.label}
                  </Text>
                  <Ionicons
                    name="arrow-forward"
                    size={13}
                    color={colors.textMuted}
                  />
                </TouchableOpacity>
              ))}
            </View>
          ) : null}
        </Card>
      ))}

      {/* Roadmap Modul */}
      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>Pengembangan Modul Berikutnya</Text>
        <StatusBadge label="Modular" tone="neutral" />
      </View>

      <View style={styles.upcomingList}>
        {upcomingModules.map((up) => (
          <Card key={up.title} style={styles.upcomingCard}>
            <View style={styles.upcomingRow}>
              <View style={styles.upcomingIcon}>
                <Ionicons
                  name={up.icon}
                  size={18}
                  color={colors.textSecondary}
                />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.upcomingTitle}>{up.title}</Text>
                <Text style={styles.upcomingDesc}>{up.desc}</Text>
              </View>
              <StatusBadge label="Segera Hadir" tone="warning" />
            </View>
          </Card>
        ))}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: {
    padding: spacing.lg,
    gap: spacing.md,
    paddingBottom: 28,
  },
  hero: {
    backgroundColor: colors.primary,
    borderRadius: radius.lg,
    padding: spacing.lg,
    gap: spacing.md,
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.22,
    shadowRadius: 12,
    elevation: 4,
  },
  heroTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  avatar: {
    width: 46,
    height: 46,
    borderRadius: radius.full,
    backgroundColor: '#1D4ED8',
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.35)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '800',
  },
  heroUser: { flex: 1 },
  heroGreeting: {
    fontSize: 12,
    color: '#93C5FD',
    fontWeight: '600',
  },
  heroFaculty: {
    fontSize: 15,
    color: '#FFFFFF',
    fontWeight: '700',
    marginTop: 2,
  },
  bellBtn: {
    width: 38,
    height: 38,
    borderRadius: radius.full,
    backgroundColor: 'rgba(255,255,255,0.14)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  bellDot: {
    position: 'absolute',
    top: 8,
    right: 9,
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#F59E0B',
  },
  heroDivider: {
    height: 1,
    backgroundColor: 'rgba(255,255,255,0.14)',
  },
  heroBottom: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  appTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: '#fff',
  },
  appSubtitle: {
    fontSize: 12,
    color: '#CBD5E1',
    marginTop: 2,
  },
  activeBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(255,255,255,0.14)',
    paddingHorizontal: spacing.sm,
    paddingVertical: 5,
    borderRadius: radius.full,
  },
  activeDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: '#34D399',
  },
  activeBadgeText: {
    color: '#fff',
    fontSize: 11,
    fontWeight: '700',
  },
  searchWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: spacing.md,
    paddingVertical: 10,
  },
  searchInput: {
    flex: 1,
    fontSize: 13,
    color: colors.textPrimary,
    paddingVertical: 0,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: spacing.xs,
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: colors.textPrimary,
  },
  sectionHint: {
    fontSize: 12,
    color: colors.textMuted,
  },
  kpiGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  kpiCard: {
    width: '48.5%',
    padding: spacing.md,
    gap: 4,
  },
  kpiIconWrap: {
    width: 34,
    height: 34,
    borderRadius: radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  kpiValue: {
    fontSize: 20,
    fontWeight: '800',
    color: colors.textPrimary,
  },
  kpiLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.textSecondary,
  },
  kpiSub: {
    fontSize: 11,
    color: colors.textMuted,
  },
  moduleCard: {
    gap: spacing.md,
  },
  moduleHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  moduleIconWrap: {
    width: 48,
    height: 48,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  moduleInfo: {
    flex: 1,
    gap: 4,
  },
  moduleTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.xs,
  },
  moduleTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: colors.textPrimary,
  },
  moduleSubtitle: {
    fontSize: 12,
    color: colors.textSecondary,
    lineHeight: 17,
  },
  subMenuGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
    paddingTop: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  subMenuTile: {
    width: '48.5%',
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    paddingHorizontal: spacing.sm,
    paddingVertical: 10,
    borderRadius: radius.sm,
    backgroundColor: colors.surfaceMuted,
    borderWidth: 1,
    borderColor: colors.border,
  },
  subMenuIcon: {
    width: 28,
    height: 28,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  subMenuLabel: {
    flex: 1,
    fontSize: 12,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  upcomingList: {
    gap: spacing.xs,
  },
  upcomingCard: {
    padding: spacing.md,
  },
  upcomingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  upcomingIcon: {
    width: 36,
    height: 36,
    borderRadius: radius.sm,
    backgroundColor: colors.background,
    alignItems: 'center',
    justifyContent: 'center',
  },
  upcomingTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  upcomingDesc: {
    fontSize: 11,
    color: colors.textSecondary,
    marginTop: 1,
  },
});
