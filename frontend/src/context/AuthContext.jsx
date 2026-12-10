import { createContext, useState, useEffect } from "react";
import { getAllMedicines } from "../services/medicineService";
import { getAllPersons, syncAllMedicalRecords } from "../services/personService";
import { processSyncQueue, clearOfflineQueue } from "../services/offlineQueueService";


// eslint-disable-next-line react-refresh/only-export-components
export const AuthContext = createContext({});

const decodeToken = (token) => {
  try {
    const payload = token.split(".")[1];
    return JSON.parse(atob(payload));
  } catch {
    return null;
  }
};

export const AuthProvider = ({ children }) => {
  const [token, setToken] = useState(() => {
    return localStorage.getItem("@medicalfield-rescuer:token") || null;
  });

  const [isSyncingOfflineData, setIsSyncingOfflineData] = useState(false);

  const user = token ? decodeToken(token) : null;
  const authenticated = !!token;

  useEffect(() => {
    if (!authenticated || !navigator.onLine) return;

    const preloadOfflineData = async () => {
      setIsSyncingOfflineData(true);
      try {
        const [, persons] = await Promise.all([
          getAllMedicines(),
          getAllPersons(),
        ]);

        if (persons?.length > 0) {
          await syncAllMedicalRecords(persons);
        }
      } catch (err) {
        console.warn("Falha no pré-carregamento offline:", err);
      } finally {
        setIsSyncingOfflineData(false);
      }
    };

    preloadOfflineData();
  }, [authenticated]);


  useEffect(() => {
    if (!authenticated) return;

    const syncPending = async () => {
      if (!navigator.onLine) return;
      const { synced } = await processSyncQueue();
      if (synced > 0) {
        const persons = await getAllPersons();
        if (persons?.length > 0) {
          await syncAllMedicalRecords(persons);
        }
      }
    };

    syncPending();
    window.addEventListener("online", syncPending);
    return () => window.removeEventListener("online", syncPending);
  }, [authenticated]);



  const login = (newToken) => {
    localStorage.setItem("@medicalfield-rescuer:token", newToken);
    setToken(newToken);
  };

  const logout = async () => {
    Object.keys(localStorage)
      .filter((key) => key.startsWith("@medicalfield-rescuer:"))
      .forEach((key) => localStorage.removeItem(key));

    await clearOfflineQueue();
    setToken(null);
  };

  return (
    <AuthContext.Provider
      value={{
        authenticated,
        token,
        user,
        login,
        logout,
        isSyncingOfflineData,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};