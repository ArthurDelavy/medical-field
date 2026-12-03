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
  { value: "RED", label: "VERMELHO (Emergência)" },
  { value: "ORANGE", label: "LARANJA (Muito Urgente)" },
  { value: "YELLOW", label: "AMARELO (Urgente)" },
  { value: "GREEN", label: "VERDE (Pouco Urgente)" },
  { value: "BLUE", label: "AZUL (Não Urgente)" },
  { value: "BLACK", label: "PRETO (Óbito / Expectante)" },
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

  return (
    <div className="min-h-screen bg-slate-950 text-brand-text flex flex-col">
      <header className="bg-brand-surface border-b border-slate-800 px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-4">
          <button
            type="button"
            onClick={() => navigate("/dashboard")}
            className="px-3 py-1.5 text-xs font-mono bg-slate-900 hover:bg-slate-800 border border-slate-700 rounded-lg transition-all"
          >
            ← CANCELAR
          </button>
          <h1 className="font-sans text-xl font-black text-brand-text">
            Novo <span className="text-brand-primary">Atendimento</span>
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
          {isOnline ? "ENVIO DIRETO" : "MODO FILA OFFLINE"}
        </span>
      </header>

      <main className="flex-1 max-w-4xl w-full mx-auto p-6">
        <form onSubmit={handleSubmit} className="flex flex-col gap-6">
          {error && (
            <div className="p-3 bg-red-500/10 border border-red-500/30 rounded-xl text-red-400 text-xs font-mono">
              {error}
            </div>
          )}

          {/* BLOCO 1: IDENTIFICAÇÃO DO PACIENTE */}
          <section className="bg-brand-surface border border-slate-800 rounded-2xl p-6 flex flex-col gap-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800 pb-4">
              <h2 className="font-bold text-base text-brand-text">
                1. Identificação do Paciente
              </h2>

              <div className="flex bg-slate-900 p-1 rounded-xl border border-slate-800 text-xs font-mono">
                <button
                  type="button"
                  onClick={() => setIsNewPerson(false)}
                  className={`px-3 py-1.5 rounded-lg transition-all ${
                    !isNewPerson
                      ? "bg-brand-primary text-slate-950 font-bold"
                      : "text-slate-400 hover:text-slate-200"
                  }`}
                >
                  Já Cadastrado
                </button>
                <button
                  type="button"
                  onClick={() => setIsNewPerson(true)}
                  className={`px-3 py-1.5 rounded-lg transition-all ${
                    isNewPerson
                      ? "bg-brand-primary text-slate-950 font-bold"
                      : "text-slate-400 hover:text-slate-200"
                  }`}
                >
                  + Novo Paciente
                </button>
              </div>
            </div>

            {!isNewPerson ? (
              <div className="flex flex-col gap-3">
                <input
                  type="text"
                  value={personSearch}
                  onChange={(e) => setPersonSearch(e.target.value)}
                  placeholder="Filtrar paciente por nome ou documento..."
                  className="bg-slate-900 border border-slate-700 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-brand-primary"
                />

                <select
                  value={selectedPersonId}
                  onChange={(e) => setSelectedPersonId(e.target.value)}
                  className="bg-slate-900 border border-slate-700 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-brand-primary"
                >
                  <option value="">-- Selecione o paciente --</option>
                  {filteredPersons.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} {p.document ? `(Doc: ${p.document})` : ""}
                    </option>
                  ))}
                </select>

                {activeRecord && (
                  <div className="mt-1 p-3.5 rounded-xl bg-red-500/10 border border-red-500/30 text-xs font-mono flex flex-col gap-1">
                    <span className="text-red-400 font-bold">
                      ALERTA DE PRONTUÁRIO • TIPO SANGUÍNEO:{" "}
                      {activeRecord.bloodType || "--"}
                    </span>
                    <span className="text-slate-200">
                      Alergias:{" "}
                      <strong>{activeRecord.allergies || "Nenhuma relatada"}</strong>
                    </span>
                    {activeRecord.comorbidities && (
                      <span className="text-slate-300">
                        Comorbidades: {activeRecord.comorbidities}
                      </span>
                    )}
                  </div>
                )}
              </div>
            ) : (
              <div className="flex flex-col gap-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-mono text-slate-400 mb-1">
                      NOME COMPLETO *
                    </label>
                    <input
                      type="text"
                      maxLength={100}
                      required={isNewPerson}
                      value={personData.name}
                      onChange={(e) =>
                        setPersonData({ ...personData, name: e.target.value })
                      }
                      placeholder="Ex: João da Silva"
                      className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:border-brand-primary"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-mono text-slate-400 mb-1">
                      GÊNERO *
                    </label>
                    <select
                      value={personData.gender}
                      onChange={(e) =>
                        setPersonData({ ...personData, gender: e.target.value })
                      }
                      className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:border-brand-primary"
                    >
                      <option value="M">Masculino (M)</option>
                      <option value="F">Feminino (F)</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-mono text-slate-400 mb-1">
                      DOCUMENTO (CPF / RG)
                    </label>
                    <input
                      type="text"
                      maxLength={100}
                      value={personData.document}
                      onChange={(e) =>
                        setPersonData({ ...personData, document: e.target.value })
                      }
                      placeholder="39495820485"
                      className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:border-brand-primary"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-mono text-slate-400 mb-1">
                      E-MAIL CONTATO DE EMERGÊNCIA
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
                      className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:border-brand-primary"
                    />
                  </div>
                </div>

                {/* PRONTUÁRIO JUNTO AO CADASTRO */}
                <div className="border-t border-slate-800 pt-4">
                  <label className="flex items-center gap-2.5 cursor-pointer text-xs font-mono text-brand-primary">
                    <input
                      type="checkbox"
                      checked={includeRecord}
                      onChange={(e) => setIncludeRecord(e.target.checked)}
                      className="accent-brand-primary w-4 h-4"
                    />
                    CRIAR PRONTUÁRIO CLÍNICO AGORA PARA ESTE PACIENTE
                  </label>

                  {includeRecord && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-4 bg-slate-900/60 p-4 rounded-xl border border-slate-800">
                      <div>
                        <label className="block text-xs font-mono text-slate-400 mb-1">
                          TIPO SANGUÍNEO
                        </label>
                        <select
                          value={recordData.bloodType}
                          onChange={(e) =>
                            setRecordData({
                              ...recordData,
                              bloodType: e.target.value,
                            })
                          }
                          className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-brand-primary"
                        >
                          {BLOOD_TYPES.map((bt) => (
                            <option key={bt.value} value={bt.value}>
                              {bt.label}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label className="block text-xs font-mono text-red-400 mb-1">
                          ALERGIAS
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
                          className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-brand-primary"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-mono text-slate-400 mb-1">
                          COMORBIDADES
                        </label>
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
                          className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-brand-primary"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-mono text-slate-400 mb-1">
                          MEDICAÇÕES DE USO CONTÍNUO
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
                          className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-brand-primary"
                        />
                      </div>

                      <div className="sm:col-span-2">
                        <label className="block text-xs font-mono text-slate-400 mb-1">
                          OBSERVAÇÕES GERAIS DO PRONTUÁRIO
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
                          className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-brand-primary"
                        />
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}
          </section>

          {/* BLOCO 2: SINAIS VITAIS, TRIAGEM E MEDICAÇÕES */}
          <section className="bg-brand-surface border border-slate-800 rounded-2xl p-6 flex flex-col gap-4">
            <h2 className="font-bold text-base text-brand-text border-b border-slate-800 pb-3">
              2. Ocorrência, Sinais Vitais & Triagem
            </h2>

            <div>
              <label className="block text-xs font-mono text-slate-400 mb-1">
                LOCAL DA OCORRÊNCIA *
              </label>
              <input
                type="text"
                maxLength={100}
                required
                value={careData.location}
                onChange={(e) =>
                  setCareData({ ...careData, location: e.target.value })
                }
                placeholder="Ex: Em frente à rótula de acesso da cidade"
                className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:border-brand-primary"
              />
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-mono text-slate-400 mb-1">
                  PA (mmHg)
                </label>
                <input
                  type="text"
                  maxLength={20}
                  value={careData.bloodPressure}
                  onChange={(e) =>
                    setCareData({ ...careData, bloodPressure: e.target.value })
                  }
                  placeholder="12/8"
                  className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3.5 py-2.5 text-sm font-mono focus:outline-none focus:border-brand-primary"
                />
              </div>

              <div>
                <label className="block text-xs font-mono text-slate-400 mb-1">
                  FC (bpm)
                </label>
                <input
                  type="number"
                  min={0}
                  value={careData.heartRate}
                  onChange={(e) =>
                    setCareData({ ...careData, heartRate: e.target.value })
                  }
                  placeholder="80"
                  className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3.5 py-2.5 text-sm font-mono focus:outline-none focus:border-brand-primary"
                />
              </div>

              <div>
                <label className="block text-xs font-mono text-slate-400 mb-1">
                  FR (irpm)
                </label>
                <input
                  type="number"
                  min={0}
                  value={careData.respiratoryRate}
                  onChange={(e) =>
                    setCareData({ ...careData, respiratoryRate: e.target.value })
                  }
                  placeholder="16"
                  className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3.5 py-2.5 text-sm font-mono focus:outline-none focus:border-brand-primary"
                />
              </div>

              <div>
                <label className="block text-xs font-mono text-slate-400 mb-1">
                  SpO2 (%)
                </label>
                <input
                  type="number"
                  min={0}
                  max={100}
                  value={careData.o2Sat}
                  onChange={(e) =>
                    setCareData({ ...careData, o2Sat: e.target.value })
                  }
                  placeholder="98"
                  className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3.5 py-2.5 text-sm font-mono focus:outline-none focus:border-brand-primary"
                />
              </div>

              <div>
                <label className="block text-xs font-mono text-slate-400 mb-1">
                  TEMP (ºC)
                </label>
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
                  className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3.5 py-2.5 text-sm font-mono focus:outline-none focus:border-brand-primary"
                />
              </div>

              <div>
                <label className="block text-xs font-mono text-slate-400 mb-1">
                  GLASGOW TOTAL (3–15)
                </label>
                <div className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2.5 text-sm font-mono font-bold text-brand-primary flex items-center justify-between">
                  <span>{glasgowTotal}</span>
                  <span className="text-[11px] text-slate-400">
                    O{glasgowParts.eye} V{glasgowParts.verbal} M{glasgowParts.motor}
                  </span>
                </div>
              </div>
            </div>

            {/* ESCALA DE GLASGOW DESTRINCHADA */}
            <div className="bg-slate-900/60 border border-slate-800 rounded-xl p-4 flex flex-col gap-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-mono text-brand-primary font-bold">
                  ESCALA DE COMA DE GLASGOW (ECG)
                </span>
                <span className="text-xs font-mono text-slate-300">
                  Pontuação: <strong className="text-brand-primary">{glasgowTotal} / 15</strong>
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-mono text-slate-400 mb-1">
                    ABERTURA OCULAR (1–4)
                  </label>
                  <select
                    value={glasgowParts.eye}
                    onChange={(e) => handleGlasgowChange("eye", e.target.value)}
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-brand-primary"
                  >
                    {GLASGOW_EYE.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-mono text-slate-400 mb-1">
                    RESPOSTA VERBAL (1–5)
                  </label>
                  <select
                    value={glasgowParts.verbal}
                    onChange={(e) => handleGlasgowChange("verbal", e.target.value)}
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-brand-primary"
                  >
                    {GLASGOW_VERBAL.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-mono text-slate-400 mb-1">
                    RESPOSTA MOTORA (1–6)
                  </label>
                  <select
                    value={glasgowParts.motor}
                    onChange={(e) => handleGlasgowChange("motor", e.target.value)}
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-brand-primary"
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
                <label className="block text-xs font-mono text-slate-400 mb-1">
                  CLASSIFICAÇÃO MANCHESTER (MTS)
                </label>
                <select
                  value={careData.mtsClassification}
                  onChange={(e) =>
                    setCareData({
                      ...careData,
                      mtsClassification: e.target.value,
                    })
                  }
                  className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:border-brand-primary"
                >
                  {CLASSIFICATIONS.map((c) => (
                    <option key={c.value} value={c.value}>
                      {c.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-mono text-slate-400 mb-1">
                  TRIAGEM START (MÚLTIPLAS VÍTIMAS)
                </label>
                <select
                  value={careData.startClassification}
                  onChange={(e) =>
                    setCareData({
                      ...careData,
                      startClassification: e.target.value,
                    })
                  }
                  className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:border-brand-primary"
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
              <label className="block text-xs font-mono text-slate-400 mb-1">
                DESCRIÇÃO CLÍNICA / CONDUTA / MEDICAÇÃO ADMINISTRADA
              </label>
              <textarea
                rows={4}
                maxLength={5000}
                value={careData.description}
                onChange={(e) =>
                  setCareData({ ...careData, description: e.target.value })
                }
                placeholder="Descreva queixa principal, achados físicos, procedimentos realizados..."
                className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:border-brand-primary"
              />
            </div>

            {/* MEDICAÇÕES ADMINISTRADAS NO ATENDIMENTO */}
            <div className="border-t border-slate-800 pt-4 flex flex-col gap-3">
              <label className="block text-xs font-mono text-brand-primary">
                MEDICAÇÕES ADMINISTRADAS (OPCIONAL)
              </label>

              <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
                <select
                  value={selectedMedId}
                  onChange={(e) => setSelectedMedId(e.target.value)}
                  className="sm:col-span-5 bg-slate-900 border border-slate-700 rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:border-brand-primary"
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
                  className="sm:col-span-3 bg-slate-900 border border-slate-700 rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:border-brand-primary"
                />

                <input
                  type="text"
                  value={medNotes}
                  onChange={(e) => setMedNotes(e.target.value)}
                  placeholder="Observação"
                  className="sm:col-span-3 bg-slate-900 border border-slate-700 rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:border-brand-primary"
                />

                <button
                  type="button"
                  onClick={handleAddMedicine}
                  disabled={!selectedMedId}
                  className="sm:col-span-1 bg-brand-primary text-slate-950 font-black rounded-xl py-2.5 text-sm disabled:opacity-40"
                >
                  +
                </button>
              </div>

              {careData.medicines.length > 0 && (
                <ul className="flex flex-col gap-2 mt-1">
                  {careData.medicines.map((item, idx) => (
                    <li
                      key={`${item.medicineId}-${idx}`}
                      className="flex items-center justify-between bg-slate-900/80 border border-slate-800 rounded-xl px-4 py-2.5 text-xs font-mono"
                    >
                      <div className="flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-3">
                        <span className="text-brand-text font-bold">
                          {item.medicineName}
                        </span>
                        {item.dosage && (
                          <span className="text-brand-primary">
                            Dose: {item.dosage}
                          </span>
                        )}
                        {item.notes && (
                          <span className="text-slate-400">({item.notes})</span>
                        )}
                      </div>

                      <button
                        type="button"
                        onClick={() => handleRemoveMedicine(idx)}
                        className="text-red-400 hover:text-red-300 px-2 py-1"
                      >
                        Remover
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </section>

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full py-4 rounded-2xl bg-brand-primary hover:opacity-90 disabled:opacity-50 text-slate-950 font-black text-sm uppercase tracking-wider transition-all"
          >
            {isSubmitting
              ? "Registrando..."
              : isOnline
              ? "Finalizar e Enviar Atendimento"
              : "Salvar Atendimento na Fila Offline"}
          </button>
        </form>
      </main>
    </div>
  );
}