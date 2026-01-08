import { create } from 'zustand';

export const useTrainingStore = create((set) => ({
  trainings: [],
  currentTraining: null,
  isTraining: false,
  trainingLogs: [],
  trainingMetrics: null,

  setTrainings: (trainings) => set({ trainings }),

  addTraining: (training) =>
    set((state) => ({
      trainings: [training, ...state.trainings],
    })),

  setCurrentTraining: (training) =>
    set({
      currentTraining: training,
      isTraining: training?.status === 'running',
    }),

  updateTrainingStatus: (trainingId, status) =>
    set((state) => ({
      trainings: state.trainings.map((t) =>
        t._id === trainingId ? { ...t, status } : t
      ),
      currentTraining:
        state.currentTraining?._id === trainingId
          ? { ...state.currentTraining, status }
          : state.currentTraining,
      isTraining: status === 'running',
    })),

  updateTrainingMetrics: (trainingId, metrics) =>
    set((state) => ({
      trainings: state.trainings.map((t) =>
        t._id === trainingId ? { ...t, metrics } : t
      ),
      currentTraining:
        state.currentTraining?._id === trainingId
          ? { ...state.currentTraining, metrics }
          : state.currentTraining,
      trainingMetrics: metrics,
    })),

  addTrainingLog: (log) =>
    set((state) => ({
      trainingLogs: [...state.trainingLogs, log],
    })),

  clearTrainingLogs: () => set({ trainingLogs: [] }),

  resetTraining: () =>
    set({
      currentTraining: null,
      isTraining: false,
      trainingLogs: [],
      trainingMetrics: null,
    }),
}));
