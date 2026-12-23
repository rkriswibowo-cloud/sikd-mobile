import type { ComponentProps, ComponentType } from 'react';
import type { Ionicons } from '@expo/vector-icons';

export type IconName = ComponentProps<typeof Ionicons>['name'];

export interface ModuleSubMenu {
  id: string;
  label: string;
  icon: IconName;
}

export interface ModuleScreenProps {
  initialSubMenuId?: string;
  onNavigateBack: () => void;
}

export interface AppModule {
  /** Unique identifier for the module, e.g. 'manajemen-rapat' */
  id: string;
  /** Display title on dashboard & header */
  title: string;
  /** Short description shown on the module card */
  subtitle: string;
  /** Ionicons icon name */
  icon: IconName;
  /** Accent color for the module card */
  accentColor: string;
  /** Sort order in the main menu */
  order: number;
  /** Feature flag to enable/disable module without deleting code */
  enabled: boolean;
  /** Optional category grouping for future expansion */
  category?: 'Tata Kelola' | 'Akademik' | 'Keuangan' | 'SDM' | 'Umum';
  /** Optional sub-menus inside the module */
  subMenus?: ModuleSubMenu[];
  /** Main React component rendered when the module is opened */
  component: ComponentType<ModuleScreenProps>;
}
