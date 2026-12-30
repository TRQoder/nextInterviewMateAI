import api from "../utils/axios";

export const getCurrentUser = async () => {
  try {
    const response = await api.get("/api/me", { timeout: 15000 });
    return response.data;
  } catch (error) {
    if (error.response?.status === 401) return null;
    throw error;
  }
};

export const useCoins = async (data) => {
  try {
    const response = await api.post("/api/auth/use-coins", data);

    return response.data;
  } catch (error) {
    throw error;
  }
};
