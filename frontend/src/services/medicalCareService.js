import { fetchApi } from "./api";
import { enqueueOperation, getPendingQueue } from "./offlineQueueService";
import { isAppOnline } from "../utils/networkStatus";

const CARES_CACHE_KEY = "@medicalfield-rescuer:cares_cache";
const PERSONS_CACHE_KEY = "@medicalfield-rescuer:persons_cache";
const RECORDS_MAP_CACHE_KEY = "@medicalfield-rescuer:records_map_cache";

export const getAllMedicalCares = async () => {
  const queue = await getPendingQueue();
  const personsCache = JSON.parse(localStorage.getItem(PERSONS_CACHE_KEY) || "[]");

  const pendingCares = queue
    .filter((item) => item.type === "CREATE_CARE")
    .map((item) => {
      const person = personsCache.find((p) => p.id === item.payload.personId);
      return {
        id: `offline-${item.id}`,
        ...item.payload,
        personName: person ? person.name : `Paciente #${item.payload.personId}`,
        isPendingSync: true,
      };
    });

  try {
    const data = await fetchApi("/atendimento");
    localStorage.setItem(CARES_CACHE_KEY, JSON.stringify(data));
    return [...pendingCares, ...data];
  } catch (error) {
    const cached = localStorage.getItem(CARES_CACHE_KEY);
    if (cached) {
      return [...pendingCares, ...JSON.parse(cached)];
    }
    if (pendingCares.length > 0) {
      return pendingCares;
    }
    throw error;
  }
};

const appendPersonToCache = (person) => {
  const cached = JSON.parse(localStorage.getItem(PERSONS_CACHE_KEY) || "[]");
  localStorage.setItem(PERSONS_CACHE_KEY, JSON.stringify([person, ...cached]));
};

const appendRecordToCache = (personId, record) => {
  const map = JSON.parse(localStorage.getItem(RECORDS_MAP_CACHE_KEY) || "{}");
  map[personId] = record;
  localStorage.setItem(RECORDS_MAP_CACHE_KEY, JSON.stringify(map));
};

export const submitMedicalCareFlow = async ({
  isNewPerson,
  selectedPersonId,
  personData,
  includeRecord,
  recordData,
  careData,
}) => {
  const nowIso = new Date().toISOString();

  const personPayload = isNewPerson
    ? {
        name: personData.name.trim(),
        gender: personData.gender,
        document: personData.document?.trim() || null,
        emergencyContactEmail: personData.emergencyContactEmail?.trim() || null,
        syncId: crypto.randomUUID(),
      }
    : null;

  const recordPayload =
    isNewPerson && includeRecord
      ? {
          personId: 0,
          bloodType: recordData.bloodType || null,
          allergies: recordData.allergies?.trim() || null,
          comorbidities: recordData.comorbidities?.trim() || null,
          continuousUseMedicines: recordData.continuousUseMedicines?.trim() || null,
          generalObservations: recordData.generalObservations?.trim() || null,
          createdAt: nowIso,
          syncId: crypto.randomUUID(),
        }
      : null;

  const carePayload = {
    personId: Number(selectedPersonId) || 0,
    location: careData.location.trim(),
    bloodPressure: careData.bloodPressure?.trim() || null,
    heartRate: careData.heartRate !== "" ? Number(careData.heartRate) : null,
    respiratoryRate: careData.respiratoryRate !== "" ? Number(careData.respiratoryRate) : null,
    o2Sat: careData.o2Sat !== "" ? Number(careData.o2Sat) : null,
    temperature: careData.temperature !== "" ? Number(careData.temperature) : null,
    glasgowScale: careData.glasgowScale !== "" ? Number(careData.glasgowScale) : null,
    mtsClassification: careData.mtsClassification || null,
    startClassification: careData.startClassification || null,
    description: careData.description?.trim() || null,
    medicines: (careData.medicines || []).map((m) => ({
      medicineId: Number(m.medicineId),
      dosage: m.dosage?.trim() || null,
      notes: m.notes?.trim() || null,
    })),
    createdAt: nowIso,
    syncId: crypto.randomUUID(),
  };

  if (isAppOnline()) {
    try {
      let targetPersonId = Number(selectedPersonId);

      if (isNewPerson) {
        const createdPerson = await fetchApi("/pessoa", {
          method: "POST",
          body: JSON.stringify(personPayload),
        });
        targetPersonId = createdPerson.id;
        appendPersonToCache(createdPerson);

        if (recordPayload) {
          recordPayload.personId = targetPersonId;
          const createdRecord = await fetchApi("/prontuario", {
            method: "POST",
            body: JSON.stringify(recordPayload),
          });
          appendRecordToCache(targetPersonId, createdRecord);
        }
      }

      carePayload.personId = targetPersonId;
      const createdCare = await fetchApi("/atendimento", {
        method: "POST",
        body: JSON.stringify(carePayload),
      });

      return { mode: "ONLINE", data: createdCare };
    } catch (error) {
      if (isAppOnline() && error.name !== "AbortError" && !error.message.includes("Failed to fetch")) {
        throw error;
      }
    }
  }

  let offlinePersonId = Number(selectedPersonId);

  if (isNewPerson) {
    offlinePersonId = -Date.now();

    await enqueueOperation({
      type: "CREATE_PERSON",
      tempPersonId: offlinePersonId,
      payload: personPayload,
    });

    appendPersonToCache({
      id: offlinePersonId,
      name: `${personPayload.name} (Pendente Sync)`,
      gender: personPayload.gender,
      document: personPayload.document,
      emergencyContactEmail: personPayload.emergencyContactEmail,
    });

    if (recordPayload) {
      recordPayload.personId = offlinePersonId;
      await enqueueOperation({
        type: "CREATE_RECORD",
        payload: recordPayload,
      });

      appendRecordToCache(offlinePersonId, {
        id: offlinePersonId,
        ...recordPayload,
      });
    }
  }

  carePayload.personId = offlinePersonId;
  await enqueueOperation({
    type: "CREATE_CARE",
    payload: carePayload,
  });

  window.dispatchEvent(new Event("offline-queue-updated"));
  return { mode: "OFFLINE_QUEUED" };
};

export const getMedicalCareById = async (id, { bypassOffline = false } = {}) => {
  const stringId = String(id);
  const personsCache = JSON.parse(localStorage.getItem(PERSONS_CACHE_KEY) || "[]");
  const medicinesCache = JSON.parse(
    localStorage.getItem("@medicalfield-rescuer:medicines_cache") || "[]"
  );

  const enrichMedicines = (meds = []) =>
    meds.map((m) => {
      const found = medicinesCache.find((item) => String(item.id) === String(m.medicineId));
      return {
        ...m,
        medicineName: m.medicineName || found?.name || `Medicamento #${m.medicineId}`,
        batchNumber: m.batchNumber || found?.batchNumber || null,
      };
    });

  if (stringId.startsWith("offline-")) {
    const queueId = stringId.replace("offline-", "");
    const queue = await getPendingQueue();
    const queueItem = queue.find(
      (item) => item.type === "CREATE_CARE" && String(item.id) === queueId
    );

    if (!queueItem) {
      throw new Error("Atendimento offline não encontrado na fila local.");
    }

    const person = personsCache.find((p) => p.id === queueItem.payload.personId);
    return {
      id: stringId,
      ...queueItem.payload,
      personName: person ? person.name : `Paciente #${queueItem.payload.personId}`,
      medicines: enrichMedicines(queueItem.payload.medicines),
      isPendingSync: true,
    };
  }

  try {
    const data = await fetchApi(`/atendimento/${id}`, { bypassOffline });
    return {
      ...data,
      medicines: enrichMedicines(data.medicines),
    };
  } catch (error) {
    if (!bypassOffline) {
      const cached = JSON.parse(localStorage.getItem(CARES_CACHE_KEY) || "[]");
      const found = cached.find((c) => String(c.id) === stringId);
      if (found) {
        return {
          ...found,
          medicines: enrichMedicines(found.medicines),
        };
      }
    }
    throw error;
  }
};