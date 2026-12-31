import React, { useCallback, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Image,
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
import { ConfirmProvider, useConfirm } from '../core/confirmStore';
import { isFirebaseConfigured } from '../core/firebase';
import { moduleRegistry } from '../core/moduleRegistry';
import { colors, radius, spacing } from '../core/theme';
import { ToastProvider, useToast } from '../core/toastStore';
import { AppUpdateProvider } from '../core/updateStore';
import { useResponsive } from '../core/useResponsive';
import { VisiMisiProvider } from '../core/visiMisiStore';
import { registerModules } from '../modules';
import { ManajemenRapatProvider } from '../modules/manajemen-rapat/store';
import { MasterDataProvider } from '../modules/master-data/store';
import { ProgramKerjaProvider } from '../modules/program-kerja/store';
import { DashboardScreen } from './DashboardScreen';
import { LoginScreen } from './LoginScreen';
import { ProfileScreen } from './ProfileScreen';
import { SplashScreen } from './SplashScreen';

const batikFooterImg = require('../../assets/batik-footer.png');

registerModules();

interface ActiveRoute {
  moduleId: string;
  subMenuId?: string;
}

type ShellTab = 'home' | 'modules' | 'profile';

const upcomingModules = [
  {
    title: 'Renop Fakultas',
    desc: 'Rencana operasional tahunan dan target kinerja',
    icon: 'clipboard-outline' as const,
  },
];

function AppShellContent() {
  const { user, isAuthLoading, logout } = useAuth();
  const { confirm } = useConfirm();
  const { showToast } = useToast();
  const { width, isWebDesktop, isWebTwoCol, isWebUltraWide, sidebarWidth } =
    useResponsive();

  const [splashDone, setSplashDone] = useState(false);
  const [activeRoute, setActiveRoute] = useState<ActiveRoute | null>(null);
  const [shellTab, setShellTab] = useState<ShellTab>('home');
  const [readNotifIds, setReadNotifIds] = useState<Record<string, boolean>>(
    () => {
      try {
        if (
          typeof window !== 'undefined' &&
          typeof window.localStorage !== 'undefined'
        ) {
          const raw = window.localStorage.getItem('sikd_read_notif_ids');
          if (raw) return JSON.parse(raw) as Record<string, boolean>;
        }
      } catch {
        // ignore storage errors
      }
      return {};
    }
  );
  const handleMarkNotifRead = useCallback((id: string) => {
    setReadNotifIds((prev) => {
      if (prev[id]) return prev;
      const next = { ...prev, [id]: true };
      try {
        if (
          typeof window !== 'undefined' &&
          typeof window.localStorage !== 'undefined'
        ) {
          window.localStorage.setItem(
            'sikd_read_notif_ids',
            JSON.stringify(next)
          );
        }
      } catch {
        // ignore storage errors
      }
      return next;
    });
  }, []);
  const handleMarkAllNotifsRead = useCallback((ids: string[]) => {
    setReadNotifIds((prev) => {
      const next = { ...prev };
      ids.forEach((id) => {
        next[id] = true;
      });
      try {
        if (
          typeof window !== 'undefined' &&
          typeof window.localStorage !== 'undefined'
        ) {
          window.localStorage.setItem(
            'sikd_read_notif_ids',
            JSON.stringify(next)
          );
        }
      } catch {
        // ignore storage errors
      }
      return next;
    });
  }, []);
  const enabledModules = useMemo(() => moduleRegistry.getEnabledModules(), []);
  const handleSplashFinish = useCallback(() => setSplashDone(true), []);

  if (!splashDone) {
    return <SplashScreen onFinish={handleSplashFinish} />;
  }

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

  const handleDesktopLogout = () => {
    confirm({
      title: 'Keluar dari Akun?',
      message: `Anda akan keluar dari akun ${user.email ?? 'Dekanat'} dan kembali ke halaman Login.`,
      confirmLabel: 'Ya, Keluar',
      cancelLabel: 'Batal',
      tone: 'danger',
      icon: 'log-out-outline',
      onConfirm: async () => {
        await logout();
        showToast('Berhasil keluar dari akun.', 'info');
      },
    });
  };

  const renderModulesTab = () => (
    <ScrollView contentContainerStyle={styles.tabContent}>
      <Text style={styles.tabTitle}>Katalog Modul SIKD</Text>
      <Text style={styles.tabSubtitle}>
        Modul aktif dan modul yang akan ditambahkan secara bertahap.
      </Text>

      <View style={isWebDesktop ? styles.webModulesGrid : undefined}>
        {enabledModules.map((mod) => (
          <Card
            key={mod.id}
            accentColor={mod.accentColor}
            style={
              isWebDesktop
                ? {
                    ...styles.modCard,
                    width: isWebTwoCol ? '48.5%' : '100%',
                    flexGrow: 1,
                  }
                : styles.modCard
            }
          >
            <TouchableOpacity
              style={styles.modRow}
              onPress={() => openModule(mod.id)}
            >
              <View style={styles.modIcon}>
                <Ionicons name={mod.icon} size={22} color={mod.accentColor} />
              </View>
              <View style={{ flex: 1, minWidth: 0 }}>
                <Text style={styles.modTitle}>{mod.title}</Text>
                <Text style={styles.modDesc}>{mod.subtitle}</Text>
              </View>
              <StatusBadge label="Aktif" tone="success" />
            </TouchableOpacity>
          </Card>
        ))}
      </View>

      <Text style={[styles.tabSubtitle, { marginTop: spacing.md }]}>
        Modul Mendatang (Coming Soon)
      </Text>
      <View style={isWebDesktop ? styles.webModulesGrid : styles.upcomingCol}>
        {upcomingModules.map((up) => (
          <Card
            key={up.title}
            style={
              isWebDesktop
                ? {
                    ...styles.modCard,
                    width: isWebTwoCol ? '48.5%' : '100%',
                    flexGrow: 1,
                  }
                : styles.modCard
            }
          >
            <View style={styles.modRow}>
              <View style={styles.modIconMuted}>
                <Ionicons
                  name={up.icon}
                  size={20}
                  color={colors.textSecondary}
                />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.modTitle}>{up.title}</Text>
                <Text style={styles.modDesc}>{up.desc}</Text>
              </View>
              <StatusBadge label="Coming Soon" tone="warning" />
            </View>
          </Card>
        ))}
      </View>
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
      onPress: () => openModule('manajemen-rapat', 'undangan'),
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

  const rapatSubMenus = [
    { id: 'undangan', label: 'Undangan Rapat', icon: 'mail-outline' as const },
    { id: 'daftar-hadir', label: 'Daftar Hadir', icon: 'people-outline' as const },
    { id: 'foto', label: 'Foto Rapat', icon: 'camera-outline' as const },
    { id: 'notulensi', label: 'Notulensi Rapat', icon: 'document-text-outline' as const },
  ];

  const desktopPageTitle = isInsideRapat
    ? 'Manajemen Rapat'
    : shellTab === 'modules'
      ? 'Katalog Modul SIKD'
      : shellTab === 'profile'
        ? 'Profil Dekan'
        : 'Dashboard Kinerja Dekan';

  return (
    <VisiMisiProvider>
      <ManajemenRapatProvider>
        <ProgramKerjaProvider>
          <MasterDataProvider>
        <SafeAreaView
          style={styles.safeArea}
          edges={['top', 'bottom', 'left', 'right']}
        >
        <View style={[styles.shellBody, isWebDesktop && styles.shellBodyDesktop]}>
          {/* Web Desktop Left Sidebar (does NOT render on Android/iOS APK) */}
          {isWebDesktop ? (
            <View style={[styles.sidebar, { width: sidebarWidth }]}>
              <View style={styles.sidebarBrand}>
                <View style={[styles.brandIcon, { backgroundColor: '#FFFFFF' }]}>
                  <Image
                    source={require('../../assets/logo.png')}
                    style={{ width: 28, height: 28 }}
                    resizeMode="contain"
                  />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.brandTitle}>SIKD Portal</Text>
                  <Text style={styles.brandSub}>Universitas Anwar Medika</Text>
                </View>
              </View>

              <ScrollView
                style={styles.sidebarNavScroll}
                contentContainerStyle={styles.sidebarNav}
                showsVerticalScrollIndicator={false}
              >
                <Text style={styles.sidebarSectionLabel}>NAVIGASI UTAMA</Text>
                {navItems.map((item) => (
                  <View key={item.key}>
                    <TouchableOpacity
                      style={[
                        styles.sidebarItem,
                        item.active && styles.sidebarItemActive,
                      ]}
                      onPress={item.onPress}
                      activeOpacity={0.8}
                    >
                      {item.active ? (
                        <>
                          <View style={styles.activeCurveTop} pointerEvents="none">
                            <View style={styles.activeCurveTopMask} />
                          </View>
                          <View style={styles.activeCurveBottom} pointerEvents="none">
                            <View style={styles.activeCurveBottomMask} />
                          </View>
                        </>
                      ) : null}
                      <Ionicons
                        name={item.active ? item.iconActive : item.iconInactive}
                        size={19}
                        color={item.active ? colors.primary : '#94A3B8'}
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

                    {/* Nested sub-menus under Manajemen Rapat on Desktop */}
                    {item.key === 'rapat' ? (
                      <View style={styles.subNavGroup}>
                        {rapatSubMenus.map((sub) => {
                          const subActive =
                            isInsideRapat &&
                            (activeRoute?.subMenuId ?? 'undangan') === sub.id;
                          return (
                            <TouchableOpacity
                              key={sub.id}
                              style={[
                                styles.subNavItem,
                                subActive && styles.subNavItemActive,
                              ]}
                              onPress={() => openModule('manajemen-rapat', sub.id)}
                            >
                              <Ionicons
                                name={sub.icon}
                                size={15}
                                color={subActive ? colors.secondary : '#94A3B8'}
                              />
                              <Text
                                style={[
                                  styles.subNavLabel,
                                  subActive && styles.subNavLabelActive,
                                ]}
                              >
                                {sub.label}
                              </Text>
                            </TouchableOpacity>
                          );
                        })}
                      </View>
                    ) : null}
                  </View>
                ))}
              </ScrollView>

              <View style={styles.sidebarFooter}>
                <View style={styles.sidebarUserRow}>
                  <View style={styles.syncDot} />
                  <Text style={styles.sidebarUser} numberOfLines={1}>
                    {user.email}
                  </Text>
                </View>
                <TouchableOpacity
                  style={styles.sidebarLogoutBtn}
                  onPress={handleDesktopLogout}
                >
                  <Ionicons name="log-out-outline" size={16} color="#FCA5A5" />
                  <Text style={styles.sidebarLogoutText}>Keluar Akun</Text>
                </TouchableOpacity>
              </View>
            </View>
          ) : null}

          <View
            style={[
              styles.mainColumn,
              isWebDesktop && styles.mainColumnDesktop,
            ]}
          >
            {/* Web Desktop Top Bar */}
            {isWebDesktop ? (
              <View style={styles.desktopTopBar}>
                <View style={{ flex: 1, minWidth: 0, paddingRight: spacing.sm }}>
                  <Text style={styles.desktopTopTitle} numberOfLines={1}>
                    {desktopPageTitle}
                  </Text>
                  <Text style={styles.desktopTopSub} numberOfLines={1}>
                    Sistem Informasi Kinerja Dekan • Universitas Anwar Medika
                  </Text>
                </View>
                <View style={styles.desktopTopRight}>
                  {width >= 900 ? (
                    <View style={styles.syncPill}>
                      <View style={styles.syncDot} />
                      <Text style={styles.syncPillText}>
                        {isFirebaseConfigured
                          ? 'Firestore Real-Time'
                          : 'Mode Lokal'}
                      </Text>
                    </View>
                  ) : null}
                  <TouchableOpacity
                    style={styles.desktopUserChip}
                    onPress={() => switchShellTab('profile')}
                  >
                    <Ionicons
                      name="person-circle-outline"
                      size={20}
                      color={colors.primary}
                    />
                    {width >= 960 ? (
                      <Text style={styles.desktopUserEmail} numberOfLines={1}>
                        {user.email}
                      </Text>
                    ) : null}
                  </TouchableOpacity>
                </View>
              </View>
            ) : null}

            <View
              style={[
                styles.shellContent,
                isWebDesktop && [
                  styles.shellContentDesktop,
                  isWebUltraWide && { maxWidth: 1520 },
                ],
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
                  readNotifIds={readNotifIds}
                  onMarkNotifRead={handleMarkNotifRead}
                  onMarkAllNotifsRead={handleMarkAllNotifsRead}
                />
              ) : shellTab === 'modules' ? (
                renderModulesTab()
              ) : (
                <ProfileScreen activeModulesCount={enabledModules.length} />
              )}
            </View>

            {/* Mobile & APK Floating Dock-Style Navigation with 3D Active Bubble & Full-Width Batik Footer */}
            {!isWebDesktop ? (
              <View style={styles.dockOuter}>
                <Image
                  source={batikFooterImg}
                  style={styles.batikFooterBg}
                  resizeMode="cover"
                  pointerEvents="none"
                />
                <View style={styles.dockWrapper}>
                  <View style={styles.dockBar}>
                  {navItems.map((item) => (
                    <TouchableOpacity
                      key={item.key}
                      style={styles.dockTab}
                      onPress={item.onPress}
                      activeOpacity={0.85}
                    >
                      {item.active ? (
                        <View style={styles.bubbleSlot}>
                          <View style={styles.bubbleHalo}>
                            <View style={styles.bubble3D}>
                              <View style={styles.bubbleGloss} />
                              <Ionicons
                                name={item.iconActive}
                                size={22}
                                color="#FFFFFF"
                              />
                            </View>
                          </View>
                          <Text style={styles.dockLabelActive}>
                            {item.label}
                          </Text>
                          <View style={styles.activeDot} />
                        </View>
                      ) : (
                        <View style={styles.inactiveSlot}>
                          <Ionicons
                            name={item.iconInactive}
                            size={20}
                            color={colors.textMuted}
                          />
                          <Text style={styles.dockLabel}>{item.label}</Text>
                        </View>
                      )}
                    </TouchableOpacity>
                  ))}
                  </View>
                </View>
              </View>
            ) : null}
          </View>
        </View>
        </SafeAreaView>
          </MasterDataProvider>
        </ProgramKerjaProvider>
      </ManajemenRapatProvider>
    </VisiMisiProvider>
  );
}

export function AppShell() {
  return (
    <ToastProvider>
      <ConfirmProvider>
        <AppUpdateProvider>
          <AuthProvider>
            <AppShellContent />
          </AuthProvider>
        </AppUpdateProvider>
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
    backgroundColor: colors.primary,
  },
  sidebar: {
    width: 264,
    backgroundColor: colors.primary,
    paddingTop: spacing.lg,
    paddingBottom: spacing.lg,
    paddingLeft: spacing.lg,
    paddingRight: 0,
    justifyContent: 'space-between',
    zIndex: 2,
  },
  sidebarBrand: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingBottom: spacing.lg,
    marginRight: spacing.lg,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.12)',
  },
  brandIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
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
  sidebarNavScroll: {
    flex: 1,
    overflow: 'visible',
  },
  sidebarNav: {
    paddingTop: spacing.lg,
    paddingBottom: spacing.lg,
    gap: 6,
  },
  sidebarSectionLabel: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1,
    color: '#7A90B8',
    marginBottom: 6,
    paddingHorizontal: spacing.sm,
  },
  sidebarItem: {
    position: 'relative',
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingHorizontal: spacing.md,
    paddingVertical: 13,
    marginRight: spacing.md,
    borderRadius: 24,
  },
  sidebarItemActive: {
    backgroundColor: colors.background,
    marginRight: 0,
    paddingRight: spacing.xl,
    borderTopLeftRadius: 26,
    borderBottomLeftRadius: 26,
    borderTopRightRadius: 0,
    borderBottomRightRadius: 0,
    zIndex: 3,
  },
  activeCurveTop: {
    position: 'absolute',
    top: -20,
    right: 0,
    width: 20,
    height: 20,
    backgroundColor: colors.background,
  },
  activeCurveTopMask: {
    width: 20,
    height: 20,
    backgroundColor: colors.primary,
    borderBottomRightRadius: 20,
  },
  activeCurveBottom: {
    position: 'absolute',
    bottom: -20,
    right: 0,
    width: 20,
    height: 20,
    backgroundColor: colors.background,
  },
  activeCurveBottomMask: {
    width: 20,
    height: 20,
    backgroundColor: colors.primary,
    borderTopRightRadius: 20,
  },
  sidebarLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#CBD5E1',
  },
  sidebarLabelActive: {
    color: colors.primary,
    fontWeight: '800',
  },
  subNavGroup: {
    marginLeft: 6,
    marginRight: spacing.lg,
    marginTop: 6,
    marginBottom: 8,
    padding: 8,
    borderRadius: 14,
    backgroundColor: 'rgba(255,255,255,0.08)',
    gap: 2,
  },
  subNavItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 8,
    paddingHorizontal: 10,
    borderRadius: 8,
  },
  subNavItemActive: {
    backgroundColor: 'rgba(255,255,255,0.14)',
  },
  subNavLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: '#B8C7E0',
  },
  subNavLabelActive: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
  sidebarFooter: {
    gap: spacing.sm,
    paddingTop: spacing.md,
    marginRight: spacing.lg,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.12)',
  },
  sidebarUserRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  syncDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#34D399',
  },
  sidebarUser: {
    flex: 1,
    fontSize: 12,
    color: '#CBD5E1',
    fontWeight: '600',
  },
  sidebarLogoutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 9,
    paddingHorizontal: 12,
    borderRadius: radius.sm,
    backgroundColor: 'rgba(185, 28, 28, 0.22)',
  },
  sidebarLogoutText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#FCA5A5',
  },
  desktopTopBar: {
    height: 66,
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    paddingHorizontal: spacing.xl,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  desktopTopTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: colors.primary,
  },
  desktopTopSub: {
    fontSize: 11,
    color: colors.textSecondary,
  },
  desktopTopRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  syncPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: colors.successBg,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: radius.full,
  },
  syncPillText: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.success,
  },
  desktopUserChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: radius.full,
    maxWidth: 220,
  },
  desktopUserEmail: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.primary,
  },
  mainColumn: {
    flex: 1,
    minWidth: 0,
  },
  mainColumnDesktop: {
    backgroundColor: colors.background,
    borderTopLeftRadius: 28,
    borderBottomLeftRadius: 28,
    marginVertical: 12,
    marginRight: 12,
    borderTopRightRadius: 24,
    borderBottomRightRadius: 24,
    overflow: 'hidden',
  },
  shellContent: {
    flex: 1,
    minWidth: 0,
  },
  shellContentDesktop: {
    maxWidth: 1280,
    width: '100%',
    alignSelf: 'center',
  },
  dockOuter: {
    position: 'relative',
    width: '100%',
    backgroundColor: 'transparent',
    overflow: 'visible',
  },
  dockWrapper: {
    paddingHorizontal: spacing.lg,
    paddingTop: 34,
    paddingBottom: spacing.md,
    backgroundColor: 'transparent',
    overflow: 'visible',
  },
  batikFooterBg: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    height: 118,
  },
  dockBar: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    backgroundColor: colors.surface,
    borderRadius: 30,
    paddingHorizontal: 10,
    height: 62,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.85)',
    overflow: 'visible',
    shadowColor: '#061229',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.22,
    shadowRadius: 18,
    elevation: 12,
  },
  dockTab: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'flex-end',
    height: '100%',
    paddingBottom: 6,
    overflow: 'visible',
  },
  inactiveSlot: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
    paddingBottom: 2,
  },
  bubbleSlot: {
    alignItems: 'center',
    justifyContent: 'flex-end',
    overflow: 'visible',
  },
  bubbleHalo: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: -30,
    marginBottom: 1,
    shadowColor: '#0D2149',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.16,
    shadowRadius: 8,
    elevation: 6,
  },
  bubble3D: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    borderTopWidth: 1.5,
    borderTopColor: 'rgba(255,255,255,0.45)',
    borderBottomWidth: 3,
    borderBottomColor: '#050F24',
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.45,
    shadowRadius: 12,
    elevation: 12,
  },
  bubbleGloss: {
    position: 'absolute',
    top: 3,
    width: 34,
    height: 16,
    borderRadius: 10,
    backgroundColor: 'rgba(255,255,255,0.22)',
  },
  dockLabel: {
    fontSize: 10,
    fontWeight: '600',
    color: colors.textMuted,
  },
  dockLabelActive: {
    fontSize: 10,
    color: colors.primary,
    fontWeight: '800',
  },
  activeDot: {
    width: 5,
    height: 5,
    borderRadius: 3,
    backgroundColor: colors.secondary,
    marginTop: 2,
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
  webModulesGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.md,
  },
  upcomingCol: {
    gap: spacing.sm,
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
