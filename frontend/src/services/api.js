import { isAppOnline } from "../utils/networkStatus";

const API_URL = import.meta.env.VITE_API_URL;

export const fetchApi = async (endpoint, options = {}) => {
  const { bypassOffline, responseType, timeout = 30000, ...fetchOptions } = options;

  if (!bypassOffline && !isAppOnline()) {
    throw new Error("Modo offline ativo");
  }

  const token = localStorage.getItem("@medicalfield-rescuer:token");

  const headers = {
    "Content-Type": "application/json",
    ...(token && { Authorization: `Bearer ${token}` }),
    ...fetchOptions.headers,
  };

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeout);

  try {
    const response = await fetch(`${API_URL}${endpoint}`, {
      ...fetchOptions,
      headers,
      signal: controller.signal,
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(errorData.message || "Erro na requisição");
    }

    if (responseType === "blob") {
      return await response.blob();
    }

    const text = await response.text();
    return text ? JSON.parse(text) : null;
  } catch (err) {
    if (err.name === "AbortError") {
      throw new Error("O servidor demorou muito para responder. Tente novamente.", {
        cause: err,
      });
    }
    throw err;
  } finally {
    clearTimeout(timeoutId);
  }
};