import { createContext, useContext, useState } from 'react';

const AuthContext = createContext({});

const decodeToken = (token) => {
  try {
    const payloadBase64 = token.split('.')[1];
    const decodedJson = atob(payloadBase64);
    return JSON.parse(decodedJson);
  } catch {
    return null;
  }
};

export const AuthProvider = ({ children }) => {
  const [token, setToken] = useState(() => {
    return localStorage.getItem('@medicalfield-rescuer:token') || null;
  });

  const user = token ? decodeToken(token) : null;

  
  
  const login = (newToken) => {
    localStorage.setItem('@medicalfield-rescuer:token', newToken);
    setToken(newToken);
  };



  const logout = () => {
    localStorage.removeItem('@medicalfield-rescuer:token');
    setToken(null);
  };

  
  
  return (
    <AuthContext.Provider value={{ authenticated: !!token, token, user, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);