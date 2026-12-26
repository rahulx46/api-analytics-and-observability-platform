import axios from "axios";

const API_BASE_URL = import.meta?.env?.VITE_API_BASE_URL ?? "/api";

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    "Content-Type": "application/json",
  },
  withCredentials: true,
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const isAuthRoute = error.config?.url?.includes("/auth/");

    if (error.response?.status === 401 && !isAuthRoute) {
      window.dispatchEvent(new Event("auth:unauthorized"));
    }

    return Promise.reject(error);
  },
);

export const authApi = {
  login: async (credentials) => {
    const response = await api.post("/auth/login", credentials);
    return response.data;
  },

  register: async (userData) => {
    const response = await api.post("/auth/register", userData);
    return response.data;
  },

  getProfile: async (options) => {
    const response = await api.get("/auth/profile", {
      signal: options?.signal,
    });
    return response.data;
  },

  logout: async () => {
    const response = await api.post("/auth/logout");
    return response.data;
  },

  updateProfile: async (profileData) => {
    const response = await api.put("/auth/profile", profileData);
    return response.data;
  },
};

export const analyticsApi = {
  getDashboard: async (params) => {
    const response = await api.get("/analytics/dashboard", { params });
    const payload = response.data || {};

    payload.data = payload.data || {};

    payload.data.stats = payload.data.stats ?? {
      totalHits: 0,
      avgLatency: 0,
      errorRate: 0,
      errorHits: 0,
      successHits: 0,
      uniqueServices: 0,
      uniqueEndpoints: 0,
    };

    payload.data.topEndpoints = payload.data.topEndpoints ?? [];
    payload.data.recentActivity = payload.data.recentActivity ?? [];

    return payload;
  },

  getStats: async (params) => {
    const response = await api.get("/analytics/stats", { params });
    return response.data;
  },

  getTopEndpoints: async (params) => {
    const response = await api.get("/analytics/top-endpoints", { params });
    return response.data;
  },

  getTimeSeries: async (params) => {
    const response = await api.get("/analytics/time-series", { params });
    return response.data;
  },
};

export const clientApi = {
  // Get the authenticated user's client
  getCurrentClient: async () => {
    const response = await api.get("/clients/current");
    return response.data;
  },

  // Get client dashboard data
  getClientDashboard: async (clientId) => {
    const params = clientId ? { clientId } : {};
    const response = await api.get("/clients/dashboard", { params });
    return response.data;
  },

  // Onboard a new client (Super Admin)
  createClient: async (clientData) => {
    const response = await api.post("/admin/clients/onboard", clientData);
    return response.data;
  },

  // Get all clients (Super Admin)
  getClients: async (params = {}) => {
    const response = await api.get("/admin/clients", { params });
    return response.data;
  },

  // Create a user for a client (Super Admin / Client Admin)
  createClientUser: async (clientId, userData) => {
    const response = await api.post(
      `/admin/clients/${clientId}/users`,
      userData,
    );
    return response.data;
  },

  // Get users belonging to a client (Super Admin / Client Admin)
  getClientUsers: async (clientId) => {
    const response = await api.get(`/admin/clients/${clientId}/users`);
    return response.data;
  },

  // Create an API key for a client (Super Admin / Client Admin)
  createApiKey: async (clientId, keyData) => {
    const response = await api.post(
      `/admin/clients/${clientId}/api/keys`,
      keyData,
    );
    return response.data;
  },

  // Get API keys for a client
  getClientApiKeys: async (clientId) => {
    const response = await api.get(`/admin/clients/${clientId}/api/keys`);
    return response.data;
  },
};

export default api;
