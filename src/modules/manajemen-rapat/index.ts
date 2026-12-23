import type { AppModule } from '../../core/moduleTypes';
import { colors } from '../../core/theme';
import {
  ManajemenRapatScreen,
  manajemenRapatSubMenus,
} from './ManajemenRapatScreen';

export const manajemenRapatModule: AppModule = {
  id: 'manajemen-rapat',
  title: 'Manajemen Rapat',
  subtitle: 'Undangan, daftar hadir, dokumentasi foto, dan notulensi rapat dekanat',
  icon: 'calendar-outline',
  accentColor: colors.primary,
  order: 1,
  enabled: true,
  category: 'Tata Kelola',
  subMenus: manajemenRapatSubMenus,
  component: ManajemenRapatScreen,
};
