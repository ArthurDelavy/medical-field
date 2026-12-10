import { fetchApi } from "./api";

export const getAdminPersons = async () => {
  return await fetchApi("/pessoa", { bypassOffline: true });
};

export const getAdminRecords = async (persons = []) => {
  try {
    return await fetchApi("/prontuario", { bypassOffline: true });
  } catch {
    const results = await Promise.allSettled(
      persons.map((p) =>
        fetchApi(`/prontuario/pessoa/${p.id}`, { bypassOffline: true })
      )
    );
    return results
      .filter((r) => r.status === "fulfilled" && r.value)
      .map((r) => r.value);
  }
};

export const getAdminMedicines = async () => {
  return await fetchApi("/medicamento", { bypassOffline: true });
};

export const createAdminMedicine = async (medicineData) => {
  const formattedExpiresAt = medicineData.expiresAt
    ? new Date(`${medicineData.expiresAt}T23:59:59.000Z`).toISOString()
    : null;

  return await fetchApi("/medicamento", {
    method: "POST",
    bypassOffline: true,
    body: JSON.stringify({
      name: medicineData.name.trim(),
      manufacturer: medicineData.manufacturer?.trim() || null,
      batchNumber: medicineData.batchNumber?.trim() || null,
      expiresAt: formattedExpiresAt,
    }),
  });
};

export const getAdminMedicalCares = async () => {
  return await fetchApi("/atendimento", { bypassOffline: true });
};


export const openMedicalCarePdf = async (careId) => {
  const pdfBlob = await fetchApi(`/atendimento/${careId}/pdf`, {
    bypassOffline: true,
    responseType: "blob",
    timeout: 15000,
  });

  const pdfUrl = URL.createObjectURL(pdfBlob);
  window.open(pdfUrl, "_blank", "noopener,noreferrer");
  setTimeout(() => URL.revokeObjectURL(pdfUrl), 60_000);
};


export async function sendMedicalCareEmail(careId, email) {
  return fetchApi(`/atendimento/${careId}/email?email=${encodeURIComponent(email.trim())}`, {
    method: "POST",
    timeout: 30000,
  });
}