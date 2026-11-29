import { fetchApi } from './api';


export const getAllMedicalCares = async () => {
  return fetchApi('/atendimento', {
    method: 'GET',
  });
};


export const createMedicalCare = async (careData) => {
  return fetchApi('/atendimento', {
    method: 'POST',
    body: JSON.stringify(careData),
  });
};