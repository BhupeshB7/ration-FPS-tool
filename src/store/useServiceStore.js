import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export const useServiceStore = create(
  persist(
    (set) => ({
      resultsBySlug: {},
      setResult: (slug, result) =>
        set((state) => ({
          resultsBySlug: { ...state.resultsBySlug, [slug]: result },
        })),
      clearResult: (slug) =>
        set((state) => {
          const next = { ...state.resultsBySlug };
          delete next[slug];
          return { resultsBySlug: next };
        }),
    }),
    {
      name: 'ration-tools-storage',
      version: 2,
      // Recalculate results after changing the comparison direction for SMART snapshots.
      migrate: () => ({ resultsBySlug: {} }),
    }
  )
);
