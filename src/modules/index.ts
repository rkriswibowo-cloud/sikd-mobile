import { moduleRegistry } from '../core/moduleRegistry';
import { manajemenRapatModule } from './manajemen-rapat';
import { masterDataModule } from './master-data';
import { monitoringProdiModule } from './monitoring-prodi';
import { programKerjaModule } from './program-kerja';
import { renstraFakultasModule } from './renstra-fakultas';

/**
 * Daftarkan semua modul aplikasi di sini.
 * Untuk menambah menu baru di masa depan:
 * 1. Buat folder baru di `src/modules/<nama-modul>/`
 * 2. Ekspor objek `AppModule` dari `index.ts` modul tersebut
 * 3. Daftarkan di array `registerModules()` di bawah ini
 */
export function registerModules(): void {
  moduleRegistry.registerMany([
    manajemenRapatModule,
    programKerjaModule,
    renstraFakultasModule,
    monitoringProdiModule,
    masterDataModule,
  ]);
}
