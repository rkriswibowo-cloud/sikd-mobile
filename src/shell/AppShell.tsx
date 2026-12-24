import React, { useMemo, useState } from 'react';
import {
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { Card } from '../core/components/Card';
import { StatusBadge } from '../core/components/StatusBadge';
import { isFirebaseConfigured } from '../core/firebase';
import { moduleRegistry } from '../core/moduleRegistry';
import { colors, radius, spacing } from '../core/theme';
import { registerModules } from '../modules';
import { DashboardScreen } from './DashboardScreen';

registerModules();

interface ActiveRoute {
  moduleId: string;
  subMenuId?: string;
}

type ShellTab = 'home' | 'modules' | 'profile';

const upcomingModules = [
  {
    title: 'Renstra Fakultas',
    desc: 'Rencana strategis jangka menengah fakultas',
    icon: 'compass-outline' as const,
  },
  {
    title: 'Renop Fakultas',
    desc: 'Rencana operasional tahunan dan target kinerja',
    icon: 'clipboard-outline' as const,
  },
  {
    title: 'Program Kerja',
    desc: 'Perencanaan dan realisasi program kerja dekanat',
    icon: 'briefcase-outline' as const,
  },
];

export function AppShell() {
  const [activeRoute, setActiveRoute] = useState<ActiveRoute | null>(null);
  const [shellTab, setShellTab] = useState<ShellTab>('home');
  const enabledModules = useMemo(() => moduleRegistry.getEnabledModules(), []);

  const activeModule = activeRoute
    ? moduleRegistry.getById(activeRoute.moduleId)
    : undefined;

  const ActiveComponent = activeModule?.component;
  const isInsideRapat = activeRoute?.moduleId === 'manajemen-rapat';

  const openModule = (moduleId: string, subMenuId?: string) => {
    setActiveRoute({ moduleId, subMenuId });
  };

  const switchShellTab = (tab: ShellTab) => {
    setActiveRoute(null);
    setShellTab(tab);
  };

  const renderModulesTab = () => (
    <ScrollView contentContainerStyle={styles.tabContent}>
      <Text style={styles.tabTitle}>Katalog Modul SIKD</Text>
      <Text style={styles.tabSubtitle}>
        Modul aktif dan modul yang akan ditambahkan secara bertahap.
      </Text>

      {enabledModules.map((mod) => (
        <Card key={mod.id} accentColor={mod.accentColor} style={styles.modCard}>
          <TouchableOpacity
            style={styles.modRow}
            onPress={() => openModule(mod.id)}
          >
            <View style={styles.modIcon}>
              <Ionicons name={mod.icon} size={22} color={mod.accentColor} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.modTitle}>{mod.title}</Text>
              <Text style={styles.modDesc}>{mod.subtitle}</Text>
            </View>
            <StatusBadge label="Aktif" tone="success" />
          </TouchableOpacity>
        </Card>
      ))}

      <Text style={[styles.tabSubtitle, { marginTop: spacing.md }]}>
        Modul Mendatang (Coming Soon)
      </Text>
      {upcomingModules.map((up) => (
        <Card key={up.title} style={styles.modCard}>
          <View style={styles.modRow}>
            <View style={styles.modIconMuted}>
              <Ionicons name={up.icon} size={20} color={colors.textSecondary} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.modTitle}>{up.title}</Text>
              <Text style={styles.modDesc}>{up.desc}</Text>
            </View>
            <StatusBadge label="Coming Soon" tone="warning" />
          </View>
        </Card>
      ))}
    </ScrollView>
  );

  const renderProfileTab = () => (
    <ScrollView contentContainerStyle={styles.tabContent}>
      <Card style={styles.profileHero}>
        <View style={styles.profileAvatar}>
          <Text style={styles.profileAvatarText}>AF</Text>
        </View>
        <Text style={styles.profileName}>Prof. Dr. Ahmad Fauzi, M.Si.</Text>
        <Text style={styles.profileRole}>Dekan Fakultas</Text>
        <StatusBadge label="Aktif • Periode 2024–2028" tone="success" />
      </Card>

      <Card style={styles.infoCard}>
        <Text style={styles.infoTitle}>Informasi Sistem</Text>
        <View style={styles.infoRow}>
          <Text style={styles.infoKey}>Aplikasi</Text>
          <Text style={styles.infoVal}>SIKD Mobile v1.0.0</Text>
        </View>
        <View style={styles.infoRow}>
          <Text style={styles.infoKey}>Arsitektur</Text>
          <Text style={styles.infoVal}>
            Modular Registry ({enabledModules.length} aktif)
          </Text>
        </View>
        <View style={styles.infoRow}>
          <Text style={styles.infoKey}>Kanal Preview</Text>
          <Text style={styles.infoVal}>EAS Update (preview)</Text>
        </View>
        <View style={styles.infoRow}>
          <Text style={styles.infoKey}>Database</Text>
          <Text style={styles.infoVal}>
            {isFirebaseConfigured ? 'Firebase Firestore' : 'Mode Lokal (Belum diisi)'}
          </Text>
        </View>
      </Card>
    </ScrollView>
  );

  return (
    <SafeAreaView
      style={styles.safeArea}
      edges={['top', 'bottom', 'left', 'right']}
    >
      <View style={styles.shellBody}>
        <View style={styles.shellContent}>
          {ActiveComponent && activeRoute ? (
            <ActiveComponent
              initialSubMenuId={activeRoute.subMenuId}
              onNavigateBack={() => switchShellTab('home')}
            />
          ) : shellTab === 'home' ? (
            <DashboardScreen
              modules={enabledModules}
              onOpenModule={openModule}
              onOpenModulesCatalog={() => switchShellTab('modules')}
            />
          ) : shellTab === 'modules' ? (
            renderModulesTab()
          ) : (
            renderProfileTab()
          )}
        </View>

        <View style={styles.bottomBar}>
          <TouchableOpacity
            style={styles.bottomTab}
            onPress={() => switchShellTab('home')}
          >
            <Ionicons
              name={!activeRoute && shellTab === 'home' ? 'grid' : 'grid-outline'}
              size={21}
              color={
                !activeRoute && shellTab === 'home'
                  ? colors.primary
                  : colors.textMuted
              }
            />
            <Text
              style={[
                styles.bottomLabel,
                !activeRoute && shellTab === 'home' && styles.bottomLabelActive,
              ]}
            >
              Beranda
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.bottomTab}
            onPress={() => openModule('manajemen-rapat')}
          >
            <Ionicons
              name={isInsideRapat ? 'calendar' : 'calendar-outline'}
              size={21}
              color={isInsideRapat ? colors.primary : colors.textMuted}
            />
            <Text
              style={[
                styles.bottomLabel,
                isInsideRapat && styles.bottomLabelActive,
              ]}
            >
              Rapat
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.bottomTab}
            onPress={() => switchShellTab('modules')}
          >
            <Ionicons
              name={
                !activeRoute && shellTab === 'modules'
                  ? 'layers'
                  : 'layers-outline'
              }
              size={21}
              color={
                !activeRoute && shellTab === 'modules'
                  ? colors.primary
                  : colors.textMuted
              }
            />
            <Text
              style={[
                styles.bottomLabel,
                !activeRoute &&
                  shellTab === 'modules' &&
                  styles.bottomLabelActive,
              ]}
            >
              Modul
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.bottomTab}
            onPress={() => switchShellTab('profile')}
          >
            <Ionicons
              name={
                !activeRoute && shellTab === 'profile'
                  ? 'person'
                  : 'person-outline'
              }
              size={21}
              color={
                !activeRoute && shellTab === 'profile'
                  ? colors.primary
                  : colors.textMuted
              }
            />
            <Text
              style={[
                styles.bottomLabel,
                !activeRoute &&
                  shellTab === 'profile' &&
                  styles.bottomLabelActive,
              ]}
            >
              Profil
            </Text>
          </TouchableOpacity>
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.background,
  },
  shellBody: {
    flex: 1,
  },
  shellContent: {
    flex: 1,
  },
  bottomBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
  },
  bottomTab: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
  },
  bottomLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: colors.textMuted,
  },
  bottomLabelActive: {
    color: colors.primary,
    fontWeight: '700',
  },
  tabContent: {
    padding: spacing.lg,
    gap: spacing.md,
    paddingBottom: 28,
  },
  tabTitle: {
    fontSize: 22,
    fontWeight: '800',
    color: colors.primary,
  },
  tabSubtitle: {
    fontSize: 13,
    color: colors.textSecondary,
    marginBottom: 4,
  },
  modCard: {
    padding: spacing.md,
  },
  modRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  modIcon: {
    width: 42,
    height: 42,
    borderRadius: radius.sm,
    backgroundColor: colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modIconMuted: {
    width: 42,
    height: 42,
    borderRadius: radius.sm,
    backgroundColor: colors.background,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.primary,
  },
  modDesc: {
    fontSize: 12,
    color: colors.textSecondary,
    marginTop: 2,
  },
  profileHero: {
    alignItems: 'center',
    gap: spacing.xs,
    paddingVertical: spacing.xl,
  },
  profileAvatar: {
    width: 68,
    height: 68,
    borderRadius: radius.full,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.xs,
  },
  profileAvatarText: {
    color: '#fff',
    fontSize: 22,
    fontWeight: '800',
  },
  profileName: {
    fontSize: 17,
    fontWeight: '800',
    color: colors.textPrimary,
  },
  profileRole: {
    fontSize: 13,
    color: colors.textSecondary,
    marginBottom: 4,
  },
  infoCard: {
    gap: spacing.sm,
  },
  infoTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.textPrimary,
    marginBottom: 4,
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 6,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  infoKey: {
    fontSize: 13,
    color: colors.textSecondary,
  },
  infoVal: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.textPrimary,
  },
});
