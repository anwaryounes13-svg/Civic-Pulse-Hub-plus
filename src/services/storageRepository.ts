import {
  CivicReport,
  CivicResource,
  DataRepository,
  Initiative,
  ParticipatingEntity,
} from '../types/civic';
import {
  SEED_ENTITIES,
  SEED_INITIATIVES,
  SEED_REPORTS,
  SEED_RESOURCES,
} from '../data/seedData';

const STORAGE_KEY = 'civicpulse_hub_demo_state_v1';

export interface PersistedDemoState {
  reports: CivicReport[];
  initiatives: Initiative[];
  resources: CivicResource[];
  entities: ParticipatingEntity[];
  duplicateDecisions: Record<string, 'confirmed' | 'dismissed'>;
}

function cloneSeed(): PersistedDemoState {
  return {
    reports: structuredClone(SEED_REPORTS),
    initiatives: structuredClone(SEED_INITIATIVES),
    resources: structuredClone(SEED_RESOURCES),
    entities: structuredClone(SEED_ENTITIES),
    duplicateDecisions: {},
  };
}

/**
 * Local browser storage repository (explicitly ephemeral demo persistence).
 * Designed behind the DataRepository interface for seamless replacement with
 * PostgreSQL / Supabase REST or Drizzle server endpoints in production.
 */
export const localDemoRepository: DataRepository = {
  mode: 'local_browser_demo',

  loadState(): PersistedDemoState {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        const seeded = cloneSeed();
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(seeded));
        return seeded;
      }
      const parsed = JSON.parse(raw) as Partial<PersistedDemoState>;
      if (
        !Array.isArray(parsed.reports) ||
        !Array.isArray(parsed.initiatives) ||
        !Array.isArray(parsed.resources) ||
        !Array.isArray(parsed.entities)
      ) {
        return cloneSeed();
      }
      return {
        reports: parsed.reports,
        initiatives: parsed.initiatives,
        resources: parsed.resources,
        entities: parsed.entities,
        duplicateDecisions: parsed.duplicateDecisions ?? {},
      };
    } catch {
      return cloneSeed();
    }
  },

  saveState(state: PersistedDemoState): void {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota issues cleanly in private/restricted browsers
    }
  },

  resetToSeed(): void {
    try {
      const seeded = cloneSeed();
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(seeded));
    } catch {
      // Ignore storage errors
    }
  },
};
