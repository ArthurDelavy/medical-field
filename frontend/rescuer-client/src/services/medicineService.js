import { fetchApi } from "./api";

const CACHE_KEY = "@medicalfield-rescuer:medicines_cache";

export const getAllMedicines = async () => {
  try {
    const data = await fetchApi("/medicamento");
    localStorage.setItem(CACHE_KEY, JSON.stringify(data));
    return data;
 
} catch (error) {
    const cached = localStorage.getItem(CACHE_KEY);
    if (cached) {
      return JSON.parse(cached);
    }
    throw error;
  }
};