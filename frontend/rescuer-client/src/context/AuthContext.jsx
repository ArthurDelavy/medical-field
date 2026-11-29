import { createContext, useState, useEffect } from "react";
import { getAllMedicines } from "../services/MedicineService";
import { getAllPersons, syncAllMedicalRecords } from "../services/personService";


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

  const login = (newToken) => {
    localStorage.setItem("@medicalfield-rescuer:token", newToken);
    setToken(newToken);
  };

  const logout = () => {
    Object.keys(localStorage)
      .filter((key) => key.startsWith("@medicalfield-rescuer:"))
      .forEach((key) => localStorage.removeItem(key));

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