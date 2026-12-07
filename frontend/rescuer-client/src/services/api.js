import { isAppOnline } from "../utils/networkStatus";

const API_URL = import.meta.env.VITE_API_URL;

export const fetchApi = async (endpoint, options = {}) => {
  if (!isAppOnline()) {
    throw new Error("Sem conexão com a internet.");
  }

  const token = localStorage.getItem("@medicalfield-rescuer:token");

  const headers = {
    "Content-Type": "application/json",
    ...(token && { Authorization: `Bearer ${token}` }),
    ...options.headers,
  };

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 3000);

  try {
    const response = await fetch(`${API_URL}${endpoint}`, {
      ...options,
      headers,
      signal: controller.signal,
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(errorData.message || "Erro na requisição");
    }

    return response.json();
  } finally {
    clearTimeout(timeoutId);
  }
};