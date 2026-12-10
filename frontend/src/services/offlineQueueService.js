import { fetchApi } from "./api";

const DB_NAME = "medicalfield_offline_db";
const DB_VERSION = 1;
const STORE_NAME = "sync_queue";



const openDB = () =>
  new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = (event) => {
      const db = event.target.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: "id", autoIncrement: true });
      }
    };

    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });




  export const enqueueOperation = async (operation) => {
  const db = await openDB();


  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, "readwrite");
    const store = tx.objectStore(STORE_NAME);
    const req = store.add({
      ...operation,
      enqueuedAt: new Date().toISOString(),
    });
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
};



export const getPendingQueue = async () => {

    const db = await openDB();


    return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, "readonly");
    const store = tx.objectStore(STORE_NAME);
    const req = store.getAll();
    req.onsuccess = () => resolve(req.result || []);
    req.onerror = () => reject(req.error);
  });
};


const removeQueueItem = async (id) => {
  const db = await openDB();

  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, "readwrite");
    const store = tx.objectStore(STORE_NAME);
    const req = store.delete(id);
    req.onsuccess = () => resolve();
    req.onerror = () => reject(req.error);
  });
};




export const clearOfflineQueue = async () => {

    const db = await openDB();


    return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, "readwrite");
    const store = tx.objectStore(STORE_NAME);
    const req = store.clear();
    req.onsuccess = () => resolve();
    req.onerror = () => reject(req.error);
  });
};

export const processSyncQueue = async () => {
  if (!navigator.onLine) return { synced: 0, remaining: (await getPendingQueue()).length };

  const queue = await getPendingQueue();
  if (queue.length === 0) return { synced: 0, remaining: 0 };

  const resolvedPersonIds = {};
  let syncedCount = 0;

  for (const item of queue) {
    try {
      const payload = { ...item.payload };

      if (payload.personId && payload.personId < 0) {
        const realId = resolvedPersonIds[payload.personId];
        if (!realId) {
          break;
        }
        payload.personId = realId;
      }



      if (item.type === "CREATE_PERSON") {
        const createdPerson = await fetchApi("/persons", {
          method: "POST",
          body: JSON.stringify(payload),
        });

        if (item.tempPersonId && createdPerson?.id) {
          resolvedPersonIds[item.tempPersonId] = createdPerson.id;
        }


    } else if (item.type === "CREATE_RECORD") {
        await fetchApi("/medical-records", {
          method: "POST",
          body: JSON.stringify(payload),
        });

    } else if (item.type === "CREATE_CARE") {
        await fetchApi("/medical-cares", {
          method: "POST",
          body: JSON.stringify(payload),
        });
      }

      await removeQueueItem(item.id);
      syncedCount++;

    } catch (err) {
      console.error(`Erro ao sincronizar item #${item.id} (${item.type}):`, err);
      break;
    }
  }

  const remaining = (await getPendingQueue()).length;
  window.dispatchEvent(new Event("offline-queue-updated"));
  return { synced: syncedCount, remaining };
};