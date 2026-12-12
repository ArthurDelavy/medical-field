import { createContext, useState, useEffect, useCallback } from "react";
import { getAllMedicines } from "../services/medicineService";
import { getAllPersons, syncAllMedicalRecords } from "../services/personService";
import { processSyncQueue, clearOfflineQueue } from "../services/offlineQueueService";
import { isAppOnline } from "../utils/networkStatus";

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

const isTokenValid = (token) => {
  const decoded = decodeToken(token);
  if (!decoded) return false;
  if (!decoded.exp) return true;
  return decoded.exp * 1000 > Date.now();
};

export const AuthProvider = ({ children }) => {
  const [token, setToken] = useState(() => {
    const saved = localStorage.getItem("@medicalfield-rescuer:token");
    if (saved && isTokenValid(saved)) {
      return saved;
    }
    localStorage.removeItem("@medicalfield-rescuer:token");
    return null;
  });

  const [isSyncingOfflineData, setIsSyncingOfflineData] = useState(false);

  const user = token ? decodeToken(token) : null;
  const authenticated = !!token && isTokenValid(token);

  const syncPending = useCallback(async () => {
    if (!authenticated || !isAppOnline()) return;

    setIsSyncingOfflineData(true);
    try {
      const { synced } = await processSyncQueue();
      if (synced > 0) {
        const persons = await getAllPersons();
        if (persons?.length > 0) {
          await syncAllMedicalRecords(persons);
        }
      }
    } catch (err) {
      console.warn("Falha ao sincronizar fila pendente:", err);
    } finally {
      setIsSyncingOfflineData(false);
    }
  }, [authenticated]);

  useEffect(() => {
    if (!authenticated || !isAppOnline()) return;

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

    const runInitialSync = async () => {
      await Promise.resolve();
      await syncPending();
    };

    runInitialSync();

    window.addEventListener("online", syncPending);
    window.addEventListener("network-mode-changed", syncPending);

    return () => {
      window.removeEventListener("online", syncPending);
      window.removeEventListener("network-mode-changed", syncPending);
    };
  }, [authenticated, syncPending]);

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
        syncPending,
        isSyncingOfflineData,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};