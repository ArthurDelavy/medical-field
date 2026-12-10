import { fetchApi } from "./api";

const PERSONS_CACHE_KEY = "@medicalfield-rescuer:persons_cache";
const RECORDS_MAP_CACHE_KEY = "@medicalfield-rescuer:records_map_cache";

export const getAllPersons = async () => {
  try {
    const data = await fetchApi("/pessoa");
    localStorage.setItem(PERSONS_CACHE_KEY, JSON.stringify(data));
    return data;
  } catch (error) {
    const cached = localStorage.getItem(PERSONS_CACHE_KEY);
    if (cached) return JSON.parse(cached);
    throw error;
  }
};

export const syncAllMedicalRecords = async (personsList = []) => {
  try {
    const records = await fetchApi("/prontuario");
    const recordsMap = {};

    records.forEach((rec) => {
      if (rec.person?.id) {
        recordsMap[rec.person.id] = rec;
      }
    });

    localStorage.setItem(RECORDS_MAP_CACHE_KEY, JSON.stringify(recordsMap));
    return recordsMap;
  } catch {
    if (navigator.onLine && personsList.length > 0) {
      const results = await Promise.allSettled(
        personsList.map((p) => fetchApi(`/prontuario/${p.id}`))
      );

      const recordsMap = {};
      results.forEach((res, idx) => {
        if (res.status === "fulfilled" && res.value) {
          recordsMap[personsList[idx].id] = res.value;
        }
      });

      if (Object.keys(recordsMap).length > 0) {
        localStorage.setItem(RECORDS_MAP_CACHE_KEY, JSON.stringify(recordsMap));
        return recordsMap;
      }
    }

    const cached = localStorage.getItem(RECORDS_MAP_CACHE_KEY);
    return cached ? JSON.parse(cached) : {};
  }
};