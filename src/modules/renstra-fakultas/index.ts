import type { AppModule } from '../../core/moduleTypes';
import { colors } from '../../core/theme';
import { RenstraFakultasScreen } from './RenstraFakultasScreen';

export const renstraFakultasModule: AppModule = {
  id: 'renstra-fakultas',
  title: 'Renstra Fakultas',
  subtitle: 'Upload dan preview dokumen rencana strategis fakultas',
  icon: 'compass-outline',
  accentColor: colors.primaryBright,
  order: 3,
  enabled: true,
  category: 'Tata Kelola',
  component: RenstraFakultasScreen,
};
