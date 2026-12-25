import type { AppModule } from '../../core/moduleTypes';
import { colors } from '../../core/theme';
import { MonitoringProdiScreen } from './MonitoringProdiScreen';

export const monitoringProdiModule: AppModule = {
  id: 'monitoring-prodi',
  title: 'Monitoring Prodi',
  subtitle: 'Checklist PPEPP LAM INFOKOM & LAMEMBA serta temuan AMI prodi',
  icon: 'school-outline',
  accentColor: colors.success,
  order: 4,
  enabled: true,
  category: 'Akademik',
  component: MonitoringProdiScreen,
};
