import type { AppModule } from '../../core/moduleTypes';
import { colors } from '../../core/theme';
import { MasterDataScreen, masterDataSubMenus } from './MasterDataScreen';

export const masterDataModule: AppModule = {
  id: 'master-data',
  title: 'Master Data',
  subtitle: 'Data dosen & jabatan (Dekan, Kaprodi, Sekprodi, dll.)',
  icon: 'id-card-outline',
  accentColor: colors.primary,
  order: 5,
  enabled: true,
  category: 'SDM',
  subMenus: masterDataSubMenus,
  component: MasterDataScreen,
};
