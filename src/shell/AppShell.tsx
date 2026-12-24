import React, { useMemo, useState } from 'react';
import {
  ActivityIndicator,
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
import { AuthProvider, useAuth } from '../core/authStore';
import { ConfirmProvider } from '../core/confirmStore';
import { moduleRegistry } from '../core/moduleRegistry';
import { colors, radius, spacing } from '../core/theme';
import { ToastProvider } from '../core/toastStore';
import { VisiMisiProvider } from '../core/visiMisiStore';
import { registerModules } from '../modules';
import { DashboardScreen } from './DashboardScreen';
import { LoginScreen } from './LoginScreen';
import { ProfileScreen } from './ProfileScreen';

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

function AppShellContent() {
  const { user, isAuthLoading } = useAuth();
  const [activeRoute, setActiveRoute] = useState<ActiveRoute | null>(null);
  const [shellTab, setShellTab] = useState<ShellTab>('home');
  const enabledModules = useMemo(() => moduleRegistry.getEnabledModules(), []);

  if (isAuthLoading) {
    return (
      <View
        style={{
          flex: 1,
          backgroundColor: colors.primary,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <ActivityIndicator size="large" color={colors.secondary} />
      </View>
    );
  }

  if (!user) {
    return <LoginScreen />;
  }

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

  const isHomeActive = !activeRoute && shellTab === 'home';
  const isModulesActive = !activeRoute && shellTab === 'modules';
  const isProfileActive = !activeRoute && shellTab === 'profile';

  return (
    <VisiMisiProvider>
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
            <ProfileScreen activeModulesCount={enabledModules.length} />
          )}
        </View>

        {/* Floating Dock-Style Navigation */}
        <View style={styles.dockWrapper}>
          <View style={styles.dockBar}>
            <TouchableOpacity
              style={[styles.dockTab, isHomeActive && styles.dockTabActive]}
              onPress={() => switchShellTab('home')}
              activeOpacity={0.8}
            >
              <Ionicons
                name={isHomeActive ? 'grid' : 'grid-outline'}
                size={20}
                color={isHomeActive ? '#FFFFFF' : colors.textMuted}
              />
              <Text
                style={[
                  styles.dockLabel,
                  isHomeActive && styles.dockLabelActive,
                ]}
              >
                Beranda
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.dockTab, isInsideRapat && styles.dockTabActive]}
              onPress={() => openModule('manajemen-rapat')}
              activeOpacity={0.8}
            >
              <Ionicons
                name={isInsideRapat ? 'calendar' : 'calendar-outline'}
                size={20}
                color={isInsideRapat ? '#FFFFFF' : colors.textMuted}
              />
              <Text
                style={[
                  styles.dockLabel,
                  isInsideRapat && styles.dockLabelActive,
                ]}
              >
                Rapat
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.dockTab, isModulesActive && styles.dockTabActive]}
              onPress={() => switchShellTab('modules')}
              activeOpacity={0.8}
            >
              <Ionicons
                name={isModulesActive ? 'layers' : 'layers-outline'}
                size={20}
                color={isModulesActive ? '#FFFFFF' : colors.textMuted}
              />
              <Text
                style={[
                  styles.dockLabel,
                  isModulesActive && styles.dockLabelActive,
                ]}
              >
                Modul
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.dockTab, isProfileActive && styles.dockTabActive]}
              onPress={() => switchShellTab('profile')}
              activeOpacity={0.8}
            >
              <Ionicons
                name={isProfileActive ? 'person' : 'person-outline'}
                size={20}
                color={isProfileActive ? '#FFFFFF' : colors.textMuted}
              />
              <Text
                style={[
                  styles.dockLabel,
                  isProfileActive && styles.dockLabelActive,
                ]}
              >
                Profil
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
      </SafeAreaView>
    </VisiMisiProvider>
  );
}

export function AppShell() {
  return (
    <ToastProvider>
      <ConfirmProvider>
        <AuthProvider>
          <AppShellContent />
        </AuthProvider>
      </ConfirmProvider>
    </ToastProvider>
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
  dockWrapper: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.xs,
    paddingBottom: spacing.sm,
    backgroundColor: 'transparent',
  },
  dockBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: 28,
    padding: 6,
    borderWidth: 1,
    borderColor: colors.border,
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.12,
    shadowRadius: 16,
    elevation: 8,
  },
  dockTab: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    paddingVertical: 10,
    borderRadius: 22,
  },
  dockTabActive: {
    backgroundColor: colors.primary,
  },
  dockLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: colors.textMuted,
  },
  dockLabelActive: {
    color: '#FFFFFF',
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
});
