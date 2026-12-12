import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { getAllPersons, syncAllMedicalRecords } from "../services/personService";
import { isAppOnline } from "../utils/networkStatus";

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

const compareAlphabetical = (a, b) =>
  String(a || "")
    .trim()
    .localeCompare(String(b || "").trim(), "pt-BR", {
      sensitivity: "base",
      numeric: true,
    });

export function People() {
  const navigate = useNavigate();

  const [persons, setPersons] = useState([]);
  const [recordsMap, setRecordsMap] = useState({});
  const [search, setSearch] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const [isOnline, setIsOnline] = useState(isAppOnline());
  const [selectedPersonId, setSelectedPersonId] = useState(null);

  useEffect(() => {
    const syncNetworkState = () => setIsOnline(isAppOnline());

    window.addEventListener("online", syncNetworkState);
    window.addEventListener("offline", syncNetworkState);
    window.addEventListener("network-mode-changed", syncNetworkState);
    return () => {
      window.removeEventListener("online", syncNetworkState);
      window.removeEventListener("offline", syncNetworkState);
      window.removeEventListener("network-mode-changed", syncNetworkState);
    };
  }, []);

  useEffect(() => {
    const loadPersonsAndRecords = async () => {
      try {
        const personsData = await getAllPersons();
        const safePersons = Array.isArray(personsData) ? personsData : [];
        setPersons(safePersons);

        const allRecords = await syncAllMedicalRecords(safePersons);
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

  const filteredPersons = persons
    .filter((p) => {
      const term = search.toLowerCase();
      return (
        p.name?.toLowerCase().includes(term) ||
        p.document?.toLowerCase().includes(term) ||
        p.emergencyContactEmail?.toLowerCase().includes(term)
      );
    })
    .sort((a, b) => compareAlphabetical(a.name, b.name));

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100 flex flex-col">
      <header className="sticky top-0 z-10 bg-zinc-950/95 backdrop-blur border-b border-zinc-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <button
              onClick={() => navigate("/dashboard")}
              className="px-2.5 py-1.5 text-xs font-medium text-zinc-300 hover:text-zinc-100 bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 rounded transition-colors"
            >
              ← Voltar
            </button>

            <div className="h-4 w-px bg-zinc-800" />

            <div className="flex items-center gap-2.5">
              <div className="w-2 h-5 bg-brand-primary rounded-xs" />
              <span className="font-semibold tracking-tight text-base text-zinc-100">
                Pacientes & Prontuários
              </span>
            </div>
          </div>

          <div
            className={`px-2.5 py-1 rounded text-xs font-mono flex items-center gap-2 border ${
              isOnline
                ? "bg-zinc-900 text-zinc-300 border-zinc-800"
                : "bg-amber-950/60 text-amber-300 border-amber-800/70"
            }`}
          >
            <span
              className={`h-1.5 w-1.5 rounded-full ${
                isOnline ? "bg-emerald-500" : "bg-amber-400"
              }`}
            />
            {isOnline ? "Online" : "Cache Offline"}
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-6 flex flex-col gap-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <h1 className="text-xl font-semibold tracking-tight text-zinc-100">
              Cadastro Clínico
            </h1>
            <p className="text-xs text-zinc-400 mt-0.5">
              Consulta de identificação, tipagem sanguínea e histórico médico
            </p>
          </div>

          <div className="w-full sm:w-96">
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Filtrar por nome, documento ou contato..."
              className="w-full bg-zinc-900/70 border border-zinc-800 rounded-md px-3.5 py-2 text-sm text-zinc-100 placeholder-zinc-500 focus:outline-none focus:border-zinc-600 transition-colors"
            />
          </div>
        </div>

        {error && (
          <div className="px-3.5 py-2.5 bg-red-950/60 border border-red-800/70 rounded-md text-red-300 text-xs">
            {error}
          </div>
        )}

        <section className="border border-zinc-800 rounded-lg bg-zinc-900/30 overflow-hidden flex-1 flex flex-col">
          <div className="px-4 py-3 border-b border-zinc-800 bg-zinc-900/60 flex items-center justify-between">
            <h2 className="text-sm font-medium text-zinc-200">
              Pacientes Registrados
            </h2>
            <span className="text-xs font-mono text-zinc-500">
              {filteredPersons.length}{" "}
              {filteredPersons.length === 1 ? "paciente" : "pacientes"}
            </span>
          </div>

          {isLoading ? (
            <div className="py-12 text-center text-xs font-mono text-zinc-500">
              Sincronizando pacientes e prontuários...
            </div>
          ) : filteredPersons.length === 0 ? (
            <div className="py-14 px-4 text-center">
              <p className="text-sm text-zinc-400">
                Nenhum paciente encontrado.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-zinc-800/80">
              <div className="hidden lg:grid lg:grid-cols-12 px-4 py-2 text-[11px] font-mono uppercase tracking-wider text-zinc-500 bg-zinc-950/40">
                <div className="col-span-4">Paciente</div>
                <div className="col-span-2">Tipo Sanguíneo</div>
                <div className="col-span-4">Documento / Contato</div>
                <div className="col-span-2 text-right">Prontuário</div>
              </div>

              {filteredPersons.map((person) => {
                const isExpanded = selectedPersonId === person.id;
                const record = recordsMap[person.id];

                return (
                  <div
                    key={person.id}
                    className={`transition-colors ${
                      isExpanded ? "bg-zinc-900/50" : "hover:bg-zinc-900/40"
                    }`}
                  >
                    <div
                      onClick={() => handleToggleRecord(person.id)}
                      className="grid grid-cols-1 lg:grid-cols-12 items-center gap-3 lg:gap-4 px-4 py-3.5 cursor-pointer"
                    >
                      <div className="lg:col-span-4 flex items-baseline gap-2.5">
                        <span className="text-xs font-mono text-zinc-500">
                          #{person.id}
                        </span>
                        <div>
                          <p className="text-sm font-medium text-zinc-100">
                            {person.name}
                          </p>
                          {person.gender && (
                            <span className="text-[11px] text-zinc-500">
                              {person.gender}
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="lg:col-span-2">
                        {record?.bloodType ? (
                          <span className="inline-flex items-center px-2 py-0.5 text-xs font-mono font-semibold rounded bg-red-950/80 text-red-300 border border-red-800/70">
                            {formatBloodType(record.bloodType)}
                          </span>
                        ) : (
                          <span className="text-xs font-mono text-zinc-600">
                            --
                          </span>
                        )}
                      </div>

                      <div className="lg:col-span-4 text-xs font-mono tabular-nums space-y-0.5">
                        <p className="text-zinc-300">
                          <span className="text-zinc-500">DOC: </span>
                          {person.document || "--"}
                        </p>
                        {person.emergencyContactEmail && (
                          <p className="text-zinc-400 truncate">
                            <span className="text-zinc-500">CONTATO: </span>
                            {person.emergencyContactEmail}
                          </p>
                        )}
                      </div>

                      <div className="lg:col-span-2 flex lg:justify-end">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleToggleRecord(person.id);
                          }}
                          className="px-2.5 py-1 text-xs font-medium text-zinc-300 hover:text-zinc-100 bg-zinc-950 hover:bg-zinc-800 border border-zinc-800 rounded transition-colors"
                        >
                          {isExpanded ? "Ocultar" : "Abrir ficha"}
                        </button>
                      </div>
                    </div>

                    {isExpanded && (
                      <div className="px-4 pb-4 pt-1">
                        <div className="border border-zinc-800 rounded-md bg-zinc-950/80 p-4">
                          {!record ? (
                            <p className="text-xs font-mono text-zinc-500">
                              Nenhum prontuário clínico cadastrado para este paciente.
                            </p>
                          ) : (
                            <div className="flex flex-col gap-4">
                              <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono text-zinc-400 border-b border-zinc-800/80 pb-2.5">
                                <div className="flex items-center gap-3">
                                  <span>PRONTUÁRIO #{record.id}</span>
                                  <span className="text-zinc-700">|</span>
                                  <span>
                                    TIPO SANGUÍNEO:{" "}
                                    <strong className="text-red-300">
                                      {formatBloodType(record.bloodType)}
                                    </strong>
                                  </span>
                                </div>
                                {record.createdAt && (
                                  <span className="text-zinc-500">
                                    Cadastrado em{" "}
                                    {new Date(record.createdAt).toLocaleDateString("pt-BR")}
                                  </span>
                                )}
                              </div>

                              <div className="grid grid-cols-1 md:grid-cols-3 border border-zinc-800/90 rounded-md divide-y md:divide-y-0 md:divide-x divide-zinc-800/90 bg-zinc-900/30">
                                <div className="p-3">
                                  <span className="text-[11px] font-mono uppercase tracking-wider text-red-400 block mb-1">
                                    Alergias
                                  </span>
                                  <p className="text-xs text-zinc-200 leading-relaxed">
                                    {record.allergies || "Nenhuma relatada"}
                                  </p>
                                </div>

                                <div className="p-3">
                                  <span className="text-[11px] font-mono uppercase tracking-wider text-amber-400 block mb-1">
                                    Comorbidades
                                  </span>
                                  <p className="text-xs text-zinc-200 leading-relaxed">
                                    {record.comorbidities || "Nenhuma registrada"}
                                  </p>
                                </div>

                                <div className="p-3">
                                  <span className="text-[11px] font-mono uppercase tracking-wider text-sky-400 block mb-1">
                                    Uso Contínuo
                                  </span>
                                  <p className="text-xs text-zinc-200 leading-relaxed">
                                    {record.continuousUseMedicines || "Nenhum"}
                                  </p>
                                </div>
                              </div>

                              <div className="border border-zinc-800/90 rounded-md bg-zinc-900/30 p-3">
                                <span className="text-[11px] font-mono uppercase tracking-wider text-zinc-400 block mb-1">
                                  Observações Gerais / Descrição
                                </span>
                                <p className="text-xs text-zinc-200 leading-relaxed">
                                  {record.generalObservations || "Nenhuma observação registrada"}
                                </p>
                              </div>
                            </div>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </main>
    </div>
  );
}