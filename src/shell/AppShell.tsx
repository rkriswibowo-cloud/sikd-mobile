import React, { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  useWindowDimensions,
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
  const { width } = useWindowDimensions();
  const isDesktop = width >= 768;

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

  const navItems = [
    {
      key: 'home',
      label: 'Beranda',
      iconActive: 'grid' as const,
      iconInactive: 'grid-outline' as const,
      active: isHomeActive,
      onPress: () => switchShellTab('home'),
    },
    {
      key: 'rapat',
      label: 'Rapat',
      iconActive: 'calendar' as const,
      iconInactive: 'calendar-outline' as const,
      active: isInsideRapat,
      onPress: () => openModule('manajemen-rapat'),
    },
    {
      key: 'modules',
      label: 'Modul',
      iconActive: 'layers' as const,
      iconInactive: 'layers-outline' as const,
      active: isModulesActive,
      onPress: () => switchShellTab('modules'),
    },
    {
      key: 'profile',
      label: 'Profil',
      iconActive: 'person' as const,
      iconInactive: 'person-outline' as const,
      active: isProfileActive,
      onPress: () => switchShellTab('profile'),
    },
  ];

  return (
    <VisiMisiProvider>
      <SafeAreaView
        style={styles.safeArea}
        edges={['top', 'bottom', 'left', 'right']}
      >
        <View style={[styles.shellBody, isDesktop && styles.shellBodyDesktop]}>
          {/* Desktop Left Sidebar */}
          {isDesktop ? (
            <View style={styles.sidebar}>
              <View style={styles.sidebarBrand}>
                <View style={styles.brandIcon}>
                  <Ionicons name="school" size={20} color="#fff" />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.brandTitle}>SIKD Portal</Text>
                  <Text style={styles.brandSub}>Universitas Anwar Medika</Text>
                </View>
              </View>

              <View style={styles.sidebarNav}>
                {navItems.map((item) => (
                  <TouchableOpacity
                    key={item.key}
                    style={[
                      styles.sidebarItem,
                      item.active && styles.sidebarItemActive,
                    ]}
                    onPress={item.onPress}
                    activeOpacity={0.8}
                  >
                    <Ionicons
                      name={item.active ? item.iconActive : item.iconInactive}
                      size={19}
                      color={item.active ? '#FFFFFF' : '#94A3B8'}
                    />
                    <Text
                      style={[
                        styles.sidebarLabel,
                        item.active && styles.sidebarLabelActive,
                      ]}
                    >
                      {item.label}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>

              <View style={styles.sidebarFooter}>
                <View style={styles.syncDot} />
                <Text style={styles.sidebarUser} numberOfLines={1}>
                  {user.email}
                </Text>
              </View>
            </View>
          ) : null}

          <View style={styles.mainColumn}>
            <View
              style={[
                styles.shellContent,
                isDesktop && styles.shellContentDesktop,
              ]}
            >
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

            {/* Mobile Floating Dock-Style Navigation */}
            {!isDesktop ? (
              <View style={styles.dockWrapper}>
                <View style={styles.dockBar}>
                  {navItems.map((item) => (
                    <TouchableOpacity
                      key={item.key}
                      style={[
                        styles.dockTab,
                        item.active && styles.dockTabActive,
                      ]}
                      onPress={item.onPress}
                      activeOpacity={0.8}
                    >
                      <Ionicons
                        name={item.active ? item.iconActive : item.iconInactive}
                        size={20}
                        color={item.active ? '#FFFFFF' : colors.textMuted}
                      />
                      <Text
                        style={[
                          styles.dockLabel,
                          item.active && styles.dockLabelActive,
                        ]}
                      >
                        {item.label}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>
            ) : null}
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
  shellBodyDesktop: {
    flexDirection: 'row',
  },
  sidebar: {
    width: 248,
    backgroundColor: colors.primary,
    padding: spacing.lg,
    justifyContent: 'space-between',
  },
  sidebarBrand: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingBottom: spacing.lg,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.12)',
  },
  brandIcon: {
    width: 38,
    height: 38,
    borderRadius: 10,
    backgroundColor: colors.secondary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  brandSub: {
    fontSize: 11,
    color: '#CBD5E1',
  },
  sidebarNav: {
    flex: 1,
    paddingTop: spacing.lg,
    gap: spacing.xs,
  },
  sidebarItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingHorizontal: spacing.md,
    paddingVertical: 12,
    borderRadius: radius.sm,
  },
  sidebarItemActive: {
    backgroundColor: colors.secondary,
  },
  sidebarLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#CBD5E1',
  },
  sidebarLabelActive: {
    color: '#FFFFFF',
    fontWeight: '800',
  },
  sidebarFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingTop: spacing.md,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.12)',
  },
  syncDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#34D399',
  },
  sidebarUser: {
    flex: 1,
    fontSize: 11,
    color: '#CBD5E1',
    fontWeight: '600',
  },
  mainColumn: {
    flex: 1,
  },
  shellContent: {
    flex: 1,
  },
  shellContentDesktop: {
    maxWidth: 1060,
    width: '100%',
    alignSelf: 'center',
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
