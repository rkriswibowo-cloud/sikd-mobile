import type { AppModule } from '../../core/moduleTypes';
import { colors } from '../../core/theme';
import { ProgramKerjaScreen } from './ProgramKerjaScreen';

export const programKerjaModule: AppModule = {
  id: 'program-kerja',
  title: 'Program Kerja',
  subtitle: 'Daftar program kerja Dekan FTB, anggaran OPEX, dan status pelaksanaan',
  icon: 'briefcase-outline',
  accentColor: colors.secondary,
  order: 2,
  enabled: true,
  category: 'Tata Kelola',
  component: ProgramKerjaScreen,
};
