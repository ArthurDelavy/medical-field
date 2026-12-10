const FORCE_OFFLINE_KEY = "@medicalfield-rescuer:force_offline";

export const isForceOffline = () => {
  return localStorage.getItem(FORCE_OFFLINE_KEY) === "true";
};

export const setForceOffline = (value) => {
  localStorage.setItem(FORCE_OFFLINE_KEY, String(value));
  window.dispatchEvent(new Event("network-mode-changed"));
};

export const isAppOnline = () => {
  return navigator.onLine && !isForceOffline();
};