import React, { useState } from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { AppHeader } from '../../core/components/AppHeader';
import type { ModuleScreenProps, ModuleSubMenu } from '../../core/moduleTypes';
import { colors, radius, spacing } from '../../core/theme';
import { ManajemenRapatProvider } from './store';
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

export function ManajemenRapatScreen({
  initialSubMenuId,
  onNavigateBack,
}: ModuleScreenProps) {
  const [activeTab, setActiveTab] = useState(
    initialSubMenuId ?? manajemenRapatSubMenus[0].id
  );

  const renderTabContent = () => {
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
    <ManajemenRapatProvider>
      <View style={styles.container}>
        <AppHeader
          title="Manajemen Rapat"
          subtitle="Undangan, Daftar Hadir, Foto & Notulensi"
          onBack={onNavigateBack}
        />

        <View style={styles.tabBarWrapper}>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.tabBar}
          >
            {manajemenRapatSubMenus.map((tab) => {
              const active = activeTab === tab.id;
              return (
                <TouchableOpacity
                  key={tab.id}
                  onPress={() => setActiveTab(tab.id)}
                  style={[styles.tabItem, active && styles.tabItemActive]}
                >
                  <Ionicons
                    name={tab.icon}
                    size={16}
                    color={active ? '#fff' : colors.textSecondary}
                  />
                  <Text
                    style={[styles.tabLabel, active && styles.tabLabelActive]}
                  >
                    {tab.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        </View>

        <View style={styles.body}>{renderTabContent()}</View>
      </View>
    </ManajemenRapatProvider>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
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
  tabItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: spacing.md,
    paddingVertical: 8,
    borderRadius: radius.full,
    backgroundColor: colors.background,
  },
  tabItemActive: {
    backgroundColor: colors.primary,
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
