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
import { moduleRegistry } from '../core/moduleRegistry';
import { colors, radius, spacing } from '../core/theme';
import { registerModules } from '../modules';
import { DashboardScreen } from './DashboardScreen';

registerModules();

interface ActiveRoute {
  moduleId: string;
  subMenuId?: string;
}

type ShellTab = 'home' | 'rapat' | 'profile';

export function AppShell() {
  const [activeRoute, setActiveRoute] = useState<ActiveRoute | null>(null);
  const [shellTab, setShellTab] = useState<ShellTab>('home');
  const enabledModules = useMemo(() => moduleRegistry.getEnabledModules(), []);

  const activeModule = activeRoute
    ? moduleRegistry.getById(activeRoute.moduleId)
    : undefined;

  const ActiveComponent = activeModule?.component;

  const openModule = (moduleId: string, subMenuId?: string) => {
    setActiveRoute({ moduleId, subMenuId });
  };

  const renderProfileTab = () => (
    <ScrollView contentContainerStyle={styles.profileContent}>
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
          <Text style={styles.infoVal}>Modular Registry ({enabledModules.length} aktif)</Text>
        </View>
        <View style={styles.infoRow}>
          <Text style={styles.infoKey}>Kanal Preview</Text>
          <Text style={styles.infoVal}>EAS Update (preview)</Text>
        </View>
      </Card>
    </ScrollView>
  );

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'bottom', 'left', 'right']}>
      {ActiveComponent && activeRoute ? (
        <ActiveComponent
          initialSubMenuId={activeRoute.subMenuId}
          onNavigateBack={() => {
            setActiveRoute(null);
            setShellTab('home');
          }}
        />
      ) : (
        <View style={styles.shellBody}>
          <View style={styles.shellContent}>
            {shellTab === 'home' ? (
              <DashboardScreen
                modules={enabledModules}
                onOpenModule={openModule}
              />
            ) : (
              renderProfileTab()
            )}
          </View>

          <View style={styles.bottomBar}>
            <TouchableOpacity
              style={styles.bottomTab}
              onPress={() => setShellTab('home')}
            >
              <Ionicons
                name={shellTab === 'home' ? 'home' : 'home-outline'}
                size={21}
                color={shellTab === 'home' ? colors.primary : colors.textMuted}
              />
              <Text
                style={[
                  styles.bottomLabel,
                  shellTab === 'home' && styles.bottomLabelActive,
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
                name="calendar-outline"
                size={21}
                color={colors.textMuted}
              />
              <Text style={styles.bottomLabel}>Rapat</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.bottomTab}
              onPress={() => setShellTab('profile')}
            >
              <Ionicons
                name={shellTab === 'profile' ? 'person' : 'person-outline'}
                size={21}
                color={shellTab === 'profile' ? colors.primary : colors.textMuted}
              />
              <Text
                style={[
                  styles.bottomLabel,
                  shellTab === 'profile' && styles.bottomLabelActive,
                ]}
              >
                Profil
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      )}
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
    backgroundColor: colors.surface,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.lg,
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
  profileContent: {
    padding: spacing.lg,
    gap: spacing.md,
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
