import api from './api';

export const authService = {
  register: async (userData) => {
    const response = await api.post('/auth/register', userData);
    return response.data;
  },

  login: async (credentials) => {
    const response = await api.post('/auth/login', credentials);
    return response.data;
  },

  getMe: async () => {
    const response = await api.get('/auth/me');
    return response.data;
  },
};

export const trainingService = {
  startTraining: async (config) => {
    const response = await api.post('/training/start', config);
    return response.data;
  },

  stopTraining: async (trainingId) => {
    const response = await api.post(`/training/${trainingId}/stop`);
    return response.data;
  },

  getTrainings: async () => {
    const response = await api.get('/training');
    return response.data;
  },

  getTraining: async (trainingId) => {
    const response = await api.get(`/training/${trainingId}`);
    return response.data;
  },
};

export const modelService = {
  generateText: async (data) => {
    const response = await api.post('/model/generate', data);
    return response.data;
  },

  getGenerations: async () => {
    const response = await api.get('/model/generations');
    return response.data;
  },

  getModelInfo: async () => {
    const response = await api.get('/model/info');
    return response.data;
  },
};
