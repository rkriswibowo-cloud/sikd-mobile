import React from 'react';
import {
  ScrollView,
  StyleSheet,
  Text,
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

export function DashboardScreen({
  modules,
  onOpenModule,
}: DashboardScreenProps) {
  return (
    <ScrollView contentContainerStyle={styles.content}>
      <View style={styles.hero}>
        <View style={styles.heroTop}>
          <View style={styles.heroIcon}>
            <Ionicons name="school-outline" size={24} color="#fff" />
          </View>
          <StatusBadge label="Arsitektur Modular" tone="info" />
        </View>
        <Text style={styles.heroTitle}>Sistem Informasi Kinerja Dekan</Text>
        <Text style={styles.heroSubtitle}>
          Portal terpadu tata kelola pimpinan fakultas. Modul dan menu dapat
          terus ditambahkan sesuai kebutuhan.
        </Text>
      </View>

      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>Menu Utama ({modules.length})</Text>
        <Text style={styles.sectionHint}>Pilih modul untuk membuka</Text>
      </View>

      {modules.map((mod) => (
        <Card key={mod.id} style={styles.moduleCard}>
          <TouchableOpacity
            style={styles.moduleHeader}
            onPress={() => onOpenModule(mod.id)}
            activeOpacity={0.75}
          >
            <View
              style={[
                styles.moduleIconWrap,
                { backgroundColor: `${mod.accentColor}18` },
              ]}
            >
              <Ionicons name={mod.icon} size={24} color={mod.accentColor} />
            </View>
            <View style={styles.moduleInfo}>
              <View style={styles.moduleTitleRow}>
                <Text style={styles.moduleTitle}>{mod.title}</Text>
                {mod.category ? (
                  <StatusBadge label={mod.category} tone="neutral" />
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
                  style={styles.subMenuBtn}
                  onPress={() => onOpenModule(mod.id, sub.id)}
                >
                  <Ionicons
                    name={sub.icon}
                    size={16}
                    color={mod.accentColor}
                  />
                  <Text style={styles.subMenuLabel}>{sub.label}</Text>
                </TouchableOpacity>
              ))}
            </View>
          ) : null}
        </Card>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: {
    padding: spacing.lg,
    gap: spacing.md,
    paddingBottom: 32,
  },
  hero: {
    backgroundColor: colors.primary,
    borderRadius: radius.lg,
    padding: spacing.xl,
    gap: spacing.sm,
  },
  heroTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  heroIcon: {
    width: 44,
    height: 44,
    borderRadius: radius.md,
    backgroundColor: 'rgba(255,255,255,0.18)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: '#fff',
    marginTop: spacing.xs,
  },
  heroSubtitle: {
    fontSize: 13,
    color: '#DBEAFE',
    lineHeight: 19,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: spacing.xs,
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  sectionHint: {
    fontSize: 12,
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
    fontWeight: '700',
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
  subMenuBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: spacing.md,
    paddingVertical: 8,
    borderRadius: radius.sm,
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
  },
  subMenuLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.textPrimary,
  },
});
