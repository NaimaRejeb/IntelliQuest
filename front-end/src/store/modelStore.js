import { create } from 'zustand';

export const useModelStore = create((set) => ({
  modelInfo: null,
  generations: [],
  currentGeneration: null,
  isGenerating: false,

  setModelInfo: (info) => set({ modelInfo: info }),

  setGenerations: (generations) => set({ generations }),

  addGeneration: (generation) =>
    set((state) => ({
      generations: [generation, ...state.generations],
      currentGeneration: generation,
    })),

  setIsGenerating: (isGenerating) => set({ isGenerating }),

  clearCurrentGeneration: () => set({ currentGeneration: null }),
}));
