import { fetchApi } from './api';

export const loginService = async (identity, password) => {
  return fetchApi('/auth/login', {
    method: 'POST',
    body: JSON.stringify({ identity, password }),
  });
};