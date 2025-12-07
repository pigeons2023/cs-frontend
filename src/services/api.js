import axios from 'axios';

const API_BASE_URL = '';

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

export const authAPI = {
  login: async (studentId, password) => {
    try {
      const response = await api.post('/api/player/login', {
        student_id: studentId,
        password: password,
      });
      return response.data;
    } catch (error) {
      throw error.response?.data || error.message;
    }
  },
  adminLogin: async (user, password) => {
    try {
      const response = await api.post('/api/admin/login', {
        user: user,
        password: password,
      });
      return response.data;
    } catch (error) {
      throw error.response?.data || error.message;
    }
  },
  scan: async (studentId, secretKey, killedStudentId) => {
    try {
      const response = await api.post('/api/player/scan', {
        student_id: studentId,
        secret_key: secretKey,
        killed_student_id: killedStudentId,
      });
      return response.data;
    } catch (error) {
      throw error.response?.data || error.message;
    }
  },
  resurrect: async (adminId, secretKey, studentId) => {
    try {
      const response = await api.post('/api/admin/resurrect', {
        id: adminId,
        secret_key: secretKey,
        student_id: studentId,
      });
      return response.data;
    } catch (error) {
      throw error.response?.data || error.message;
    }
  },
  sseSend: async (adminId, secretKey, message) => {
    try {
      const response = await api.post('/api/admin/sseSend', {
        id: adminId,
        secret_key: secretKey,
        message: message,
      });
      return response.data;
    } catch (error) {
      throw error.response?.data || error.message;
    }
  },
};

export default api;
