import type { AppModule } from './moduleTypes';

class ModuleRegistry {
  private modules = new Map<string, AppModule>();

  register(mod: AppModule): void {
    this.modules.set(mod.id, mod);
  }

  registerMany(mods: AppModule[]): void {
    for (const mod of mods) {
      this.register(mod);
    }
  }

  getById(id: string): AppModule | undefined {
    return this.modules.get(id);
  }

  getEnabledModules(): AppModule[] {
    return Array.from(this.modules.values())
      .filter((m) => m.enabled)
      .sort((a, b) => a.order - b.order);
  }

  getAllModules(): AppModule[] {
    return Array.from(this.modules.values()).sort((a, b) => a.order - b.order);
  }
}

export const moduleRegistry = new ModuleRegistry();
