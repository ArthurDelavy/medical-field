import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { getAllPersons, syncAllMedicalRecords } from "../services/personService";

const BLOOD_TYPE_LABELS = {
  A_POSITIVE: "A+",
  A_NEGATIVE: "A-",
  B_POSITIVE: "B+",
  B_NEGATIVE: "B-",
  AB_POSITIVE: "AB+",
  AB_NEGATIVE: "AB-",
  O_POSITIVE: "O+",
  O_NEGATIVE: "O-",
};

export function People() {
  const navigate = useNavigate();

  const [persons, setPersons] = useState([]);
  const [recordsMap, setRecordsMap] = useState({});
  const [search, setSearch] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const [isOnline, setIsOnline] = useState(navigator.onLine);
  const [selectedPersonId, setSelectedPersonId] = useState(null);

  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);

    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);
    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, []);

  useEffect(() => {
    const loadPersonsAndRecords = async () => {
      try {
        const personsData = await getAllPersons();
        setPersons(personsData);

        // Sincroniza e salva todos os prontuários no localStorage
        const allRecords = await syncAllMedicalRecords(personsData);
        setRecordsMap(allRecords);
      } catch (err) {
        setError(err.message || "Não foi possível carregar os pacientes.");
        console.error(err);
      } finally {
        setIsLoading(false);
      }
    };

    loadPersonsAndRecords();
  }, []);

  const handleToggleRecord = (personId) => {
    setSelectedPersonId((prev) => (prev === personId ? null : personId));
  };

  const formatBloodType = (bloodType) => {
    if (!bloodType) return "--";
    return BLOOD_TYPE_LABELS[bloodType] || bloodType;
  };

  const filteredPersons = persons.filter((p) => {
    const term = search.toLowerCase();
    return (
      p.name?.toLowerCase().includes(term) ||
      p.document?.toLowerCase().includes(term) ||
      p.emergencyContactEmail?.toLowerCase().includes(term)
    );
  });

  return (
    <div className="min-h-screen bg-slate-950 text-brand-text flex flex-col">
      <header className="bg-brand-surface border-b border-slate-800 px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-4">
          <button
            onClick={() => navigate("/dashboard")}
            className="px-3 py-1.5 text-xs font-mono bg-slate-900 hover:bg-slate-800 border border-slate-700 rounded-lg transition-all"
          >
            ← VOLTAR
          </button>

          <h1 className="font-sans text-xl font-black text-brand-text">
            Pacientes <span className="text-brand-primary">& Prontuários</span>
          </h1>
        </div>

        <span
          className={`px-2.5 py-1 rounded-full text-xs font-mono flex items-center gap-1.5 border ${
            isOnline
              ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/30"
              : "bg-amber-500/10 text-amber-400 border-amber-500/30"
          }`}
        >
          <span
            className={`h-2 w-2 rounded-full ${
              isOnline ? "bg-emerald-400 animate-pulse" : "bg-amber-400"
            }`}
          />
          {isOnline ? "ONLINE" : "CACHE OFFLINE"}
        </span>
      </header>

      <main className="flex-1 max-w-6xl w-full mx-auto p-6 flex flex-col gap-6">
        <div className="flex flex-col sm:flex-row gap-4 justify-between items-stretch sm:items-center">
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar paciente por nome, documento ou e-mail de emergência..."
            className="flex-1 bg-brand-surface border border-slate-700/80 rounded-xl px-4 py-3 text-sm text-brand-text placeholder-slate-500 focus:outline-none focus:border-brand-primary"
          />

          <div className="bg-brand-surface border border-slate-800 px-4 py-3 rounded-xl font-mono text-xs flex items-center justify-between sm:justify-start gap-3">
            <span className="text-slate-400">PRONTUÁRIOS EM CACHE:</span>
            <span className="text-base font-bold text-emerald-400">
              {Object.keys(recordsMap).length}
            </span>
          </div>
        </div>

        {error && (
          <div className="p-3 bg-red-500/10 border border-red-500/30 rounded-lg text-red-400 text-xs font-mono">
            {error}
          </div>
        )}

        {isLoading ? (
          <p className="text-sm font-mono text-slate-400 py-12 text-center">
            Sincronizando pacientes e prontuários...
          </p>
        ) : filteredPersons.length === 0 ? (
          <div className="text-center py-12 bg-brand-surface border border-dashed border-slate-700 rounded-2xl">
            <p className="text-slate-400 text-sm">
              Nenhum paciente encontrado.
            </p>
          </div>
        ) : (
          <div className="flex flex-col gap-4">
            {filteredPersons.map((person) => {
              const isExpanded = selectedPersonId === person.id;
              const record = recordsMap[person.id];

              return (
                <div
                  key={person.id}
                  className="bg-brand-surface border border-slate-800 rounded-2xl overflow-hidden transition-all"
                >
                  <div className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div>
                      <div className="flex items-center gap-2.5 flex-wrap">
                        <span className="text-xs font-mono text-slate-500">
                          #{person.id}
                        </span>
                        <h2 className="font-bold text-lg text-brand-text">
                          {person.name}
                        </h2>
                        {record?.bloodType && (
                          <span className="px-2 py-0.5 text-xs font-mono font-bold rounded bg-red-500/15 text-red-400 border border-red-500/30">
                            {formatBloodType(record.bloodType)}
                          </span>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs font-mono text-slate-400 mt-1.5">
                        <span>DOC: {person.document || "--"}</span>
                        {person.gender && <span>GÊNERO: {person.gender}</span>}
                        {person.emergencyContactEmail && (
                          <span>EMERGÊNCIA: {person.emergencyContactEmail}</span>
                        )}
                      </div>
                    </div>

                    <button
                      onClick={() => handleToggleRecord(person.id)}
                      className="px-4 py-2 text-xs font-mono uppercase bg-slate-900 hover:bg-slate-800 border border-slate-700 rounded-xl transition-all self-start sm:self-center"
                    >
                      {isExpanded ? "Ocultar Prontuário" : "Ver Prontuário"}
                    </button>
                  </div>

                  {isExpanded && (
                    <div className="border-t border-slate-800 bg-slate-900/60 p-5">
                      {!record ? (
                        <p className="text-xs font-mono text-slate-400">
                          Nenhum prontuário clínico cadastrado para este paciente.
                        </p>
                      ) : (
                        <div className="flex flex-col gap-4">
                          <div className="flex items-center justify-between text-xs font-mono text-slate-400 border-b border-slate-800/80 pb-3">
                            <span>
                              PRONTUÁRIO #{record.id} • TIPO SANGUÍNEO:{" "}
                              <strong className="text-red-400">
                                {formatBloodType(record.bloodType)}
                              </strong>
                            </span>
                            {record.createdAt && (
                              <span>
                                CRIADO EM:{" "}
                                {new Date(record.createdAt).toLocaleDateString("pt-BR")}
                              </span>
                            )}
                          </div>

                          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
                            <div className="bg-slate-950/70 p-3.5 rounded-xl border border-red-500/20">
                              <span className="font-mono text-red-400 uppercase block mb-1">
                                Alergias
                              </span>
                              <p className="text-slate-200">
                                {record.allergies || "Nenhuma relatada"}
                              </p>
                            </div>

                            <div className="bg-slate-950/70 p-3.5 rounded-xl border border-slate-800">
                              <span className="font-mono text-amber-400 uppercase block mb-1">
                                Comorbidades
                              </span>
                              <p className="text-slate-200">
                                {record.comorbidities || "Nenhuma registrada"}
                              </p>
                            </div>

                            <div className="bg-slate-950/70 p-3.5 rounded-xl border border-slate-800">
                              <span className="font-mono text-brand-primary uppercase block mb-1">
                                Uso Contínuo
                              </span>
                              <p className="text-slate-200">
                                {record.continuousUseMedicines || "Nenhum"}
                              </p>
                            </div>

                            {record.generalObservations && (
                              <div className="md:col-span-3 bg-slate-950/70 p-3.5 rounded-xl border border-slate-800">
                                <span className="font-mono text-slate-400 uppercase block mb-1">
                                  Observações Gerais
                                </span>
                                <p className="text-slate-200">
                                  {record.generalObservations}
                                </p>
                              </div>
                            )}
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
}