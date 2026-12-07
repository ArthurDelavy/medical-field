import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { getAllPersons, syncAllMedicalRecords } from "../services/personService";
import { submitMedicalCareFlow } from "../services/medicalCareService";
import { getAllMedicines } from "../services/medicineService";

const BLOOD_TYPES = [
  { value: "", label: "Não informado" },
  { value: "A_POSITIVE", label: "A+" },
  { value: "A_NEGATIVE", label: "A-" },
  { value: "B_POSITIVE", label: "B+" },
  { value: "B_NEGATIVE", label: "B-" },
  { value: "AB_POSITIVE", label: "AB+" },
  { value: "AB_NEGATIVE", label: "AB-" },
  { value: "O_POSITIVE", label: "O+" },
  { value: "O_NEGATIVE", label: "O-" },
];

const CLASSIFICATIONS = [
  { value: "", label: "Não classificado" },
  { value: "RED", label: "Vermelho - Emergência" },
  { value: "ORANGE", label: "Laranja - Muito Urgente" },
  { value: "YELLOW", label: "Amarelo - Urgente" },
  { value: "GREEN", label: "Verde - Pouco Urgente" },
  { value: "BLUE", label: "Azul - Não Urgente" },
  { value: "BLACK", label: "Preto - Óbito / Expectante" },
];

const GLASGOW_EYE = [
  { value: 4, label: "4 - Espontânea" },
  { value: 3, label: "3 - Ao comando verbal / som" },
  { value: 2, label: "2 - À pressão / estímulo doloroso" },
  { value: 1, label: "1 - Ausente" },
];

const GLASGOW_VERBAL = [
  { value: 5, label: "5 - Orientado" },
  { value: 4, label: "4 - Confuso" },
  { value: 3, label: "3 - Palavras inapropriadas" },
  { value: 2, label: "2 - Sons incompreensíveis" },
  { value: 1, label: "1 - Ausente" },
];

const GLASGOW_MOTOR = [
  { value: 6, label: "6 - Obedece a comandos" },
  { value: 5, label: "5 - Localiza estímulo / dor" },
  { value: 4, label: "4 - Flexão normal / retirada" },
  { value: 3, label: "3 - Flexão anormal (decorticação)" },
  { value: 2, label: "2 - Extensão anormal (descerebração)" },
  { value: 1, label: "1 - Ausente" },
];

export function NewMedicalCare() {
  const navigate = useNavigate();
  const [isOnline, setIsOnline] = useState(navigator.onLine);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");

  const [persons, setPersons] = useState([]);
  const [recordsMap, setRecordsMap] = useState({});
  const [personSearch, setPersonSearch] = useState("");

  const [isNewPerson, setIsNewPerson] = useState(false);
  const [selectedPersonId, setSelectedPersonId] = useState("");

  const [availableMedicines, setAvailableMedicines] = useState([]);
  const [selectedMedId, setSelectedMedId] = useState("");
  const [medDosage, setMedDosage] = useState("");
  const [medNotes, setMedNotes] = useState("");

  const [glasgowParts, setGlasgowParts] = useState({
    eye: 4,
    verbal: 5,
    motor: 6,
  });

  const [personData, setPersonData] = useState({
    name: "",
    gender: "M",
    document: "",
    emergencyContactEmail: "",
  });

  const [includeRecord, setIncludeRecord] = useState(true);
  const [recordData, setRecordData] = useState({
    bloodType: "",
    allergies: "",
    comorbidities: "",
    continuousUseMedicines: "",
    generalObservations: "",
  });

  const [careData, setCareData] = useState({
    location: "",
    bloodPressure: "",
    heartRate: "",
    respiratoryRate: "",
    o2Sat: "",
    temperature: "",
    glasgowScale: "15",
    mtsClassification: "",
    startClassification: "",
    description: "",
    medicines: [],
  });

  const glasgowTotal =
    Number(glasgowParts.eye) +
    Number(glasgowParts.verbal) +
    Number(glasgowParts.motor);

  useEffect(() => {
    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);
    window.addEventListener("online", onOnline);
    window.addEventListener("offline", onOffline);
    return () => {
      window.removeEventListener("online", onOnline);
      window.removeEventListener("offline", onOffline);
    };
  }, []);

  useEffect(() => {
    const loadCache = async () => {
      try {
        const [list, meds] = await Promise.all([
          getAllPersons(),
          getAllMedicines(),
        ]);
        setPersons(list);
        setAvailableMedicines(Array.isArray(meds) ? meds : []);
        const map = await syncAllMedicalRecords(list);
        setRecordsMap(map);
      } catch (err) {
        console.warn("Usando cache local:", err);
      }
    };
    loadCache();
  }, []);

  const filteredPersons = persons.filter((p) => {
    const term = personSearch.toLowerCase();
    return (
      p.name?.toLowerCase().includes(term) ||
      p.document?.toLowerCase().includes(term)
    );
  });

  const activeRecord =
    !isNewPerson && selectedPersonId ? recordsMap[selectedPersonId] : null;

  const handleGlasgowChange = (part, value) => {
    const updatedParts = {
      ...glasgowParts,
      [part]: Number(value),
    };
    const total = updatedParts.eye + updatedParts.verbal + updatedParts.motor;

    setGlasgowParts(updatedParts);
    setCareData((prev) => ({
      ...prev,
      glasgowScale: String(total),
    }));
  };

  const handleAddMedicine = () => {
    if (!selectedMedId) return;

    const medObj = availableMedicines.find(
      (m) => String(m.id) === String(selectedMedId)
    );
    if (!medObj) return;

    setCareData((prev) => ({
      ...prev,
      medicines: [
        ...prev.medicines,
        {
          medicineId: medObj.id,
          medicineName: medObj.name,
          dosage: medDosage.trim(),
          notes: medNotes.trim(),
        },
      ],
    }));

    setSelectedMedId("");
    setMedDosage("");
    setMedNotes("");
  };

  const handleRemoveMedicine = (indexToRemove) => {
    setCareData((prev) => ({
      ...prev,
      medicines: prev.medicines.filter((_, idx) => idx !== indexToRemove),
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (!isNewPerson && !selectedPersonId) {
      setError("Selecione um paciente cadastrado ou alterne para 'Novo Paciente'.");
      return;
    }

    if (isNewPerson && !personData.name.trim()) {
      setError("O nome do paciente é obrigatório.");
      return;
    }

    if (!careData.location.trim()) {
      setError("Informe o local da ocorrência.");
      return;
    }

    setIsSubmitting(true);
    try {
      const payloadCareData = {
        ...careData,
        glasgowScale: String(glasgowTotal),
        medicines: careData.medicines.map(({ medicineId, dosage, notes }) => ({
          medicineId: Number(medicineId),
          dosage,
          notes,
        })),
      };

      const result = await submitMedicalCareFlow({
        isNewPerson,
        selectedPersonId,
        personData,
        includeRecord,
        recordData,
        careData: payloadCareData,
      });

      if (result.mode === "OFFLINE_QUEUED") {
        alert(
          "Sem conexão: Atendimento salvo na fila offline e será enviado automaticamente assim que a internet voltar."
        );
      }

      navigate("/dashboard");
    } catch (err) {
      setError(err.message || "Erro ao registrar atendimento.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const inputClass =
    "w-full bg-zinc-950/80 border border-zinc-800 rounded-md px-3 py-2 text-sm text-zinc-100 placeholder-zinc-600 focus:outline-none focus:border-zinc-600 transition-colors";
  const labelClass = "block text-xs font-medium text-zinc-400 mb-1.5";

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100 flex flex-col">
      <header className="sticky top-0 z-10 bg-zinc-950/95 backdrop-blur border-b border-zinc-800">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={() => navigate("/dashboard")}
              className="px-2.5 py-1.5 text-xs font-medium text-zinc-300 hover:text-zinc-100 bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 rounded transition-colors"
            >
              ← Voltar
            </button>

            <div className="h-4 w-px bg-zinc-800" />

            <div className="flex items-center gap-2.5">
              <div className="w-2 h-5 bg-brand-primary rounded-xs" />
              <span className="font-semibold tracking-tight text-base text-zinc-100">
                Novo Atendimento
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
            {isOnline ? "Envio Direto" : "Fila Offline"}
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 py-6">
        <form onSubmit={handleSubmit} className="flex flex-col gap-6">
          {error && (
            <div className="px-3.5 py-2.5 bg-red-950/60 border border-red-800/70 rounded-md text-red-300 text-xs">
              {error}
            </div>
          )}

          <section className="border border-zinc-800 rounded-lg bg-zinc-900/30 overflow-hidden">
            <div className="px-4 py-3 border-b border-zinc-800 bg-zinc-900/60 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <span className="text-xs font-mono text-zinc-500">01</span>
                <h2 className="text-sm font-medium text-zinc-200">
                  Identificação do Paciente
                </h2>
              </div>

              <div className="inline-flex bg-zinc-950 p-0.5 rounded-md border border-zinc-800 text-xs">
                <button
                  type="button"
                  onClick={() => setIsNewPerson(false)}
                  className={`px-3 py-1 rounded transition-colors ${
                    !isNewPerson
                      ? "bg-zinc-800 text-zinc-100 font-medium"
                      : "text-zinc-400 hover:text-zinc-200"
                  }`}
                >
                  Já Cadastrado
                </button>
                <button
                  type="button"
                  onClick={() => setIsNewPerson(true)}
                  className={`px-3 py-1 rounded transition-colors ${
                    isNewPerson
                      ? "bg-zinc-800 text-zinc-100 font-medium"
                      : "text-zinc-400 hover:text-zinc-200"
                  }`}
                >
                  + Novo Paciente
                </button>
              </div>
            </div>

            <div className="p-4 sm:p-5">
              {!isNewPerson ? (
                <div className="flex flex-col gap-3">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <input
                      type="text"
                      value={personSearch}
                      onChange={(e) => setPersonSearch(e.target.value)}
                      placeholder="Filtrar por nome ou documento..."
                      className={inputClass}
                    />

                    <select
                      value={selectedPersonId}
                      onChange={(e) => setSelectedPersonId(e.target.value)}
                      className={inputClass}
                    >
                      <option value="">-- Selecione o paciente --</option>
                      {filteredPersons.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.name} {p.document ? `(Doc: ${p.document})` : ""}
                        </option>
                      ))}
                    </select>
                  </div>

                  {activeRecord && (
                    <div className="mt-1 p-3.5 rounded-md bg-red-950/40 border border-red-800/60 text-xs flex flex-col gap-1.5">
                      <div className="flex items-center justify-between text-red-300 font-mono">
                        <span className="font-semibold">
                          ALERTA DE PRONTUÁRIO
                        </span>
                        <span>
                          TIPO SANGUÍNEO: {activeRecord.bloodType || "--"}
                        </span>
                      </div>
                      <p className="text-zinc-200">
                        <span className="text-zinc-400">Alergias: </span>
                        <strong>
                          {activeRecord.allergies || "Nenhuma relatada"}
                        </strong>
                      </p>
                      {activeRecord.comorbidities && (
                        <p className="text-zinc-300">
                          <span className="text-zinc-400">Comorbidades: </span>
                          {activeRecord.comorbidities}
                        </p>
                      )}
                    </div>
                  )}
                </div>
              ) : (
                <div className="flex flex-col gap-5">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className={labelClass}>Nome completo *</label>
                      <input
                        type="text"
                        maxLength={100}
                        required={isNewPerson}
                        value={personData.name}
                        onChange={(e) =>
                          setPersonData({ ...personData, name: e.target.value })
                        }
                        placeholder="Ex: João da Silva"
                        className={inputClass}
                      />
                    </div>

                    <div>
                      <label className={labelClass}>Gênero *</label>
                      <select
                        value={personData.gender}
                        onChange={(e) =>
                          setPersonData({ ...personData, gender: e.target.value })
                        }
                        className={inputClass}
                      >
                        <option value="M">Masculino (M)</option>
                        <option value="F">Feminino (F)</option>
                      </select>
                    </div>

                    <div>
                      <label className={labelClass}>Documento (CPF / RG)</label>
                      <input
                        type="text"
                        maxLength={100}
                        value={personData.document}
                        onChange={(e) =>
                          setPersonData({
                            ...personData,
                            document: e.target.value,
                          })
                        }
                        placeholder="39495820485"
                        className={`${inputClass} font-mono`}
                      />
                    </div>

                    <div>
                      <label className={labelClass}>
                        E-mail contato de emergência
                      </label>
                      <input
                        type="email"
                        maxLength={100}
                        value={personData.emergencyContactEmail}
                        onChange={(e) =>
                          setPersonData({
                            ...personData,
                            emergencyContactEmail: e.target.value,
                          })
                        }
                        placeholder="contato@dominio.com"
                        className={inputClass}
                      />
                    </div>
                  </div>

                  <div className="border-t border-zinc-800/80 pt-4">
                    <label className="inline-flex items-center gap-2.5 cursor-pointer text-xs font-medium text-zinc-200">
                      <input
                        type="checkbox"
                        checked={includeRecord}
                        onChange={(e) => setIncludeRecord(e.target.checked)}
                        className="accent-brand-primary w-3.5 h-3.5 rounded"
                      />
                      Criar prontuário clínico agora para este paciente
                    </label>

                    {includeRecord && (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-4 bg-zinc-950/60 p-4 rounded-md border border-zinc-800/90">
                        <div>
                          <label className={labelClass}>Tipo sanguíneo</label>
                          <select
                            value={recordData.bloodType}
                            onChange={(e) =>
                              setRecordData({
                                ...recordData,
                                bloodType: e.target.value,
                              })
                            }
                            className={inputClass}
                          >
                            {BLOOD_TYPES.map((bt) => (
                              <option key={bt.value} value={bt.value}>
                                {bt.label}
                              </option>
                            ))}
                          </select>
                        </div>

                        <div>
                          <label className="block text-xs font-medium text-red-400 mb-1.5">
                            Alergias
                          </label>
                          <input
                            type="text"
                            value={recordData.allergies}
                            onChange={(e) =>
                              setRecordData({
                                ...recordData,
                                allergies: e.target.value,
                              })
                            }
                            placeholder="Ex: Dipirona, Penicilina..."
                            className={inputClass}
                          />
                        </div>

                        <div>
                          <label className={labelClass}>Comorbidades</label>
                          <input
                            type="text"
                            value={recordData.comorbidities}
                            onChange={(e) =>
                              setRecordData({
                                ...recordData,
                                comorbidities: e.target.value,
                              })
                            }
                            placeholder="Ex: Hipertensão, Diabetes..."
                            className={inputClass}
                          />
                        </div>

                        <div>
                          <label className={labelClass}>
                            Medicações de uso contínuo
                          </label>
                          <input
                            type="text"
                            value={recordData.continuousUseMedicines}
                            onChange={(e) =>
                              setRecordData({
                                ...recordData,
                                continuousUseMedicines: e.target.value,
                              })
                            }
                            placeholder="Ex: Metformina 850mg"
                            className={inputClass}
                          />
                        </div>

                        <div className="sm:col-span-2">
                          <label className={labelClass}>
                            Observações gerais do prontuário
                          </label>
                          <input
                            type="text"
                            value={recordData.generalObservations}
                            onChange={(e) =>
                              setRecordData({
                                ...recordData,
                                generalObservations: e.target.value,
                              })
                            }
                            placeholder="Histórico cirúrgico, restrições..."
                            className={inputClass}
                          />
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          </section>

          <section className="border border-zinc-800 rounded-lg bg-zinc-900/30 overflow-hidden">
            <div className="px-4 py-3 border-b border-zinc-800 bg-zinc-900/60 flex items-center gap-2.5">
              <span className="text-xs font-mono text-zinc-500">02</span>
              <h2 className="text-sm font-medium text-zinc-200">
                Ocorrência, Sinais Vitais & Triagem
              </h2>
            </div>

            <div className="p-4 sm:p-5 flex flex-col gap-5">
              <div>
                <label className={labelClass}>Local da ocorrência *</label>
                <input
                  type="text"
                  maxLength={100}
                  required
                  value={careData.location}
                  onChange={(e) =>
                    setCareData({ ...careData, location: e.target.value })
                  }
                  placeholder="Ex: Em frente à rótula de acesso da cidade"
                  className={inputClass}
                />
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
                <div>
                  <label className={labelClass}>PA (mmHg)</label>
                  <input
                    type="text"
                    maxLength={20}
                    value={careData.bloodPressure}
                    onChange={(e) =>
                      setCareData({
                        ...careData,
                        bloodPressure: e.target.value,
                      })
                    }
                    placeholder="120/80"
                    className={`${inputClass} font-mono tabular-nums`}
                  />
                </div>

                <div>
                  <label className={labelClass}>FC (bpm)</label>
                  <input
                    type="number"
                    min={0}
                    value={careData.heartRate}
                    onChange={(e) =>
                      setCareData({ ...careData, heartRate: e.target.value })
                    }
                    placeholder="80"
                    className={`${inputClass} font-mono tabular-nums`}
                  />
                </div>

                <div>
                  <label className={labelClass}>FR (irpm)</label>
                  <input
                    type="number"
                    min={0}
                    value={careData.respiratoryRate}
                    onChange={(e) =>
                      setCareData({
                        ...careData,
                        respiratoryRate: e.target.value,
                      })
                    }
                    placeholder="16"
                    className={`${inputClass} font-mono tabular-nums`}
                  />
                </div>

                <div>
                  <label className={labelClass}>SpO₂ (%)</label>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    value={careData.o2Sat}
                    onChange={(e) =>
                      setCareData({ ...careData, o2Sat: e.target.value })
                    }
                    placeholder="98"
                    className={`${inputClass} font-mono tabular-nums`}
                  />
                </div>

                <div>
                  <label className={labelClass}>Temp (ºC)</label>
                  <input
                    type="number"
                    step="0.1"
                    min={25}
                    max={45}
                    value={careData.temperature}
                    onChange={(e) =>
                      setCareData({ ...careData, temperature: e.target.value })
                    }
                    placeholder="36.5"
                    className={`${inputClass} font-mono tabular-nums`}
                  />
                </div>

                <div>
                  <label className={labelClass}>Glasgow (3–15)</label>
                  <div className="w-full bg-zinc-950 border border-zinc-800 rounded-md px-3 py-2 text-sm font-mono tabular-nums flex items-center justify-between">
                    <span className="font-semibold text-zinc-100">
                      {glasgowTotal}
                    </span>
                    <span className="text-[11px] text-zinc-500">
                      O{glasgowParts.eye} V{glasgowParts.verbal} M
                      {glasgowParts.motor}
                    </span>
                  </div>
                </div>
              </div>

              <div className="bg-zinc-950/60 border border-zinc-800/90 rounded-md p-4 flex flex-col gap-3">
                <div className="flex items-center justify-between border-b border-zinc-800/80 pb-2.5">
                  <span className="text-xs font-medium text-zinc-300">
                    Escala de Coma de Glasgow (ECG)
                  </span>
                  <span className="text-xs font-mono tabular-nums text-zinc-400">
                    Total: <strong className="text-zinc-100">{glasgowTotal} / 15</strong>
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className={labelClass}>Abertura ocular (1–4)</label>
                    <select
                      value={glasgowParts.eye}
                      onChange={(e) =>
                        handleGlasgowChange("eye", e.target.value)
                      }
                      className={inputClass}
                    >
                      {GLASGOW_EYE.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className={labelClass}>Resposta verbal (1–5)</label>
                    <select
                      value={glasgowParts.verbal}
                      onChange={(e) =>
                        handleGlasgowChange("verbal", e.target.value)
                      }
                      className={inputClass}
                    >
                      {GLASGOW_VERBAL.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className={labelClass}>Resposta motora (1–6)</label>
                    <select
                      value={glasgowParts.motor}
                      onChange={(e) =>
                        handleGlasgowChange("motor", e.target.value)
                      }
                      className={inputClass}
                    >
                      {GLASGOW_MOTOR.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className={labelClass}>
                    Classificação Manchester (MTS)
                  </label>
                  <select
                    value={careData.mtsClassification}
                    onChange={(e) =>
                      setCareData({
                        ...careData,
                        mtsClassification: e.target.value,
                      })
                    }
                    className={inputClass}
                  >
                    {CLASSIFICATIONS.map((c) => (
                      <option key={c.value} value={c.value}>
                        {c.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className={labelClass}>
                    Triagem START (Múltiplas vítimas)
                  </label>
                  <select
                    value={careData.startClassification}
                    onChange={(e) =>
                      setCareData({
                        ...careData,
                        startClassification: e.target.value,
                      })
                    }
                    className={inputClass}
                  >
                    {CLASSIFICATIONS.map((c) => (
                      <option key={c.value} value={c.value}>
                        {c.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className={labelClass}>
                  Descrição clínica / Conduta
                </label>
                <textarea
                  rows={4}
                  maxLength={5000}
                  value={careData.description}
                  onChange={(e) =>
                    setCareData({ ...careData, description: e.target.value })
                  }
                  placeholder="Descreva queixa principal, achados físicos, procedimentos realizados..."
                  className={inputClass}
                />
              </div>

              <div className="border-t border-zinc-800/80 pt-4 flex flex-col gap-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-zinc-300">
                    Medicações administradas (Opcional)
                  </span>
                  {careData.medicines.length > 0 && (
                    <span className="text-xs font-mono text-zinc-500">
                      {careData.medicines.length}{" "}
                      {careData.medicines.length === 1
                        ? "adicionada"
                        : "adicionadas"}
                    </span>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
                  <select
                    value={selectedMedId}
                    onChange={(e) => setSelectedMedId(e.target.value)}
                    className="sm:col-span-5 bg-zinc-950/80 border border-zinc-800 rounded-md px-3 py-2 text-sm text-zinc-100 focus:outline-none focus:border-zinc-600 transition-colors"
                  >
                    <option value="">-- Selecione o medicamento --</option>
                    {availableMedicines.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.name}
                      </option>
                    ))}
                  </select>

                  <input
                    type="text"
                    value={medDosage}
                    onChange={(e) => setMedDosage(e.target.value)}
                    placeholder="Dosagem (ex: 500mg IV)"
                    className="sm:col-span-3 bg-zinc-950/80 border border-zinc-800 rounded-md px-3 py-2 text-sm text-zinc-100 placeholder-zinc-600 focus:outline-none focus:border-zinc-600 transition-colors"
                  />

                  <input
                    type="text"
                    value={medNotes}
                    onChange={(e) => setMedNotes(e.target.value)}
                    placeholder="Observação"
                    className="sm:col-span-3 bg-zinc-950/80 border border-zinc-800 rounded-md px-3 py-2 text-sm text-zinc-100 placeholder-zinc-600 focus:outline-none focus:border-zinc-600 transition-colors"
                  />

                  <button
                    type="button"
                    onClick={handleAddMedicine}
                    disabled={!selectedMedId}
                    className="sm:col-span-1 bg-zinc-800 hover:bg-zinc-700 text-zinc-100 font-medium rounded-md py-2 text-sm border border-zinc-700 disabled:opacity-40 transition-colors"
                  >
                    +
                  </button>
                </div>

                {careData.medicines.length > 0 && (
                  <div className="border border-zinc-800 rounded-md divide-y divide-zinc-800/80 bg-zinc-950/60 mt-1">
                    {careData.medicines.map((item, idx) => (
                      <div
                        key={`${item.medicineId}-${idx}`}
                        className="flex items-center justify-between gap-3 px-3.5 py-2.5 text-xs"
                      >
                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                          <span className="font-medium text-zinc-100">
                            {item.medicineName}
                          </span>
                          {item.dosage && (
                            <span className="font-mono text-zinc-300 bg-zinc-900 px-2 py-0.5 rounded border border-zinc-800">
                              {item.dosage}
                            </span>
                          )}
                          {item.notes && (
                            <span className="text-zinc-400">{item.notes}</span>
                          )}
                        </div>

                        <button
                          type="button"
                          onClick={() => handleRemoveMedicine(idx)}
                          className="text-xs text-zinc-400 hover:text-red-400 transition-colors"
                        >
                          Remover
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </section>

          <div className="flex items-center justify-end gap-3 pt-1">
            <button
              type="button"
              onClick={() => navigate("/dashboard")}
              className="px-4 py-2.5 rounded-md bg-zinc-900 hover:bg-zinc-800 text-zinc-300 text-sm font-medium border border-zinc-800 transition-colors"
            >
              Cancelar
            </button>

            <button
              type="submit"
              disabled={isSubmitting}
              className="px-5 py-2.5 rounded-md bg-brand-primary hover:bg-brand-hover disabled:opacity-50 text-white font-medium text-sm transition-colors"
            >
              {isSubmitting
                ? "Registrando..."
                : isOnline
                ? "Finalizar e Enviar Atendimento"
                : "Salvar na Fila Offline"}
            </button>
          </div>
        </form>
      </main>
    </div>
  );
}