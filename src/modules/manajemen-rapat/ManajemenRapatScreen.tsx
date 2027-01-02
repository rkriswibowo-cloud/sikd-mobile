import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { AppHeader } from '../../core/components/AppHeader';
import { KeyboardModalWrapper } from '../../core/components/KeyboardModalWrapper';
import type { ModuleScreenProps, ModuleSubMenu } from '../../core/moduleTypes';
import { useResponsive } from '../../core/useResponsive';
import { colors, radius, spacing } from '../../core/theme';
import { useManajemenRapat } from './store';
import { UndanganRapatTab } from './screens/UndanganRapatTab';
import { DaftarHadirTab } from './screens/DaftarHadirTab';
import { FotoRapatTab } from './screens/FotoRapatTab';
import { NotulensiRapatTab } from './screens/NotulensiRapatTab';

export const manajemenRapatSubMenus: ModuleSubMenu[] = [
  { id: 'undangan', label: 'Undangan', icon: 'mail-outline' },
  { id: 'daftar-hadir', label: 'Daftar Hadir', icon: 'people-outline' },
  { id: 'foto', label: 'Foto Rapat', icon: 'camera-outline' },
  { id: 'notulensi', label: 'Notulensi', icon: 'document-text-outline' },
];

function ManajemenRapatContent({
  initialSubMenuId,
  onNavigateBack,
}: ModuleScreenProps) {
  const { isWebDesktop } = useResponsive();
  const { isLoading, syncError } = useManajemenRapat();
  const [activeTab, setActiveTab] = useState(
    initialSubMenuId ?? manajemenRapatSubMenus[0].id
  );

  useEffect(() => {
    if (initialSubMenuId) {
      setActiveTab(initialSubMenuId);
    }
  }, [initialSubMenuId]);

  const renderTabButtons = (compact?: boolean) =>
    manajemenRapatSubMenus.map((tab) => {
      const active = activeTab === tab.id;
      const showLabel = compact || active;
      return (
        <TouchableOpacity
          key={tab.id}
          onPress={() => setActiveTab(tab.id)}
          accessibilityLabel={tab.label}
          style={[
            styles.tabItem,
            compact && styles.tabItemDesktop,
            !showLabel && styles.tabItemIconOnly,
            active && styles.tabItemActive,
          ]}
        >
          <Ionicons
            name={tab.icon}
            size={compact ? 16 : 18}
            color={active ? '#fff' : colors.textSecondary}
          />
          {showLabel ? (
            <Text style={[styles.tabLabel, active && styles.tabLabelActive]}>
              {tab.label}
            </Text>
          ) : null}
        </TouchableOpacity>
      );
    });

  const renderTabContent = () => {
    if (isLoading) {
      return (
        <View style={styles.loadingWrap}>
          <ActivityIndicator size="large" color={colors.primary} />
          <Text style={styles.loadingText}>Memuat data dari Firestore...</Text>
        </View>
      );
    }

    switch (activeTab) {
      case 'undangan':
        return <UndanganRapatTab />;
      case 'daftar-hadir':
        return <DaftarHadirTab />;
      case 'foto':
        return <FotoRapatTab />;
      case 'notulensi':
        return <NotulensiRapatTab />;
      default:
        return <UndanganRapatTab />;
    }
  };

  return (
    <View style={styles.container}>
      <AppHeader
        title="Manajemen Rapat"
        subtitle="Undangan, Daftar Hadir, Foto & Notulensi"
        onBack={onNavigateBack}
        rightAction={
          isWebDesktop ? (
            <View style={styles.tabBarDesktop}>
              {renderTabButtons(true)}
            </View>
          ) : undefined
        }
      />

      {syncError ? (
        <View style={styles.errorBanner}>
          <Ionicons name="warning-outline" size={16} color={colors.danger} />
          <Text style={styles.errorText} numberOfLines={2}>
            Firestore Error: {syncError}
          </Text>
        </View>
      ) : null}

      {!isWebDesktop ? (
        <View style={styles.tabBarWrapper}>
          <View style={styles.tabBarExtended}>{renderTabButtons(false)}</View>
        </View>
      ) : null}

      <KeyboardModalWrapper style={styles.body}>
        {renderTabContent()}
      </KeyboardModalWrapper>
    </View>
  );
}

export function ManajemenRapatScreen(props: ModuleScreenProps) {
  return <ManajemenRapatContent {...props} />;
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    backgroundColor: colors.dangerBg,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
  },
  errorText: {
    flex: 1,
    fontSize: 12,
    fontWeight: '600',
    color: colors.danger,
  },
  loadingWrap: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
  },
  loadingText: {
    fontSize: 13,
    color: colors.textSecondary,
  },
  tabBarWrapper: {
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  tabBar: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    gap: spacing.xs,
  },
  tabBarExtended: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    gap: spacing.sm,
  },
  tabBarDesktop: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: spacing.xs,
  },
  tabItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingHorizontal: spacing.md,
    paddingVertical: 8,
    borderRadius: radius.full,
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
  },
  tabItemIconOnly: {
    width: 42,
    height: 42,
    paddingHorizontal: 0,
    paddingVertical: 0,
  },
  tabItemDesktop: {
    paddingHorizontal: spacing.md,
    paddingVertical: 7,
  },
  tabItemActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
    paddingHorizontal: spacing.lg,
  },
  tabLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.textSecondary,
  },
  tabLabelActive: {
    color: '#fff',
  },
  body: {
    flex: 1,
  },
});
