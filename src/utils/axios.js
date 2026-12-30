import axios from "axios";
const api = axios.create({
  baseURL: "",
  withCredentials: true,
  timeout: 125000,
});
api.interceptors.response.use(
  (response) => response,
  (error) => {
    const url = error.config?.url;
    if (
      typeof window !== "undefined" &&
      error.response?.status === 401 &&
      url !== "/api/me" &&
      url !== "/api/auth/login"
    ) {
      window.dispatchEvent(new Event("interview-session-expired"));
    }
    return Promise.reject(error);
  },
);
export default api;
