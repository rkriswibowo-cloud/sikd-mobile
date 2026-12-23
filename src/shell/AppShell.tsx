import React, { useMemo, useState } from 'react';
import { StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { moduleRegistry } from '../core/moduleRegistry';
import { colors } from '../core/theme';
import { registerModules } from '../modules';
import { DashboardScreen } from './DashboardScreen';

registerModules();

interface ActiveRoute {
  moduleId: string;
  subMenuId?: string;
}

export function AppShell() {
  const [activeRoute, setActiveRoute] = useState<ActiveRoute | null>(null);
  const enabledModules = useMemo(() => moduleRegistry.getEnabledModules(), []);

  const activeModule = activeRoute
    ? moduleRegistry.getById(activeRoute.moduleId)
    : undefined;

  const ActiveComponent = activeModule?.component;

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
      {ActiveComponent && activeRoute ? (
        <ActiveComponent
          initialSubMenuId={activeRoute.subMenuId}
          onNavigateBack={() => setActiveRoute(null)}
        />
      ) : (
        <DashboardScreen
          modules={enabledModules}
          onOpenModule={(moduleId, subMenuId) =>
            setActiveRoute({ moduleId, subMenuId })
          }
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.surface,
  },
});
