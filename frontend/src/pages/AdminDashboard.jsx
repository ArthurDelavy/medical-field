import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../hooks/useAuth";
import {
  createAdminMedicine,
  getAdminMedicalCares,
  getAdminMedicines,
  getAdminPersons,
  getAdminRecords,
} from "../services/adminService";

const BLOOD_LABELS = {
  A_POSITIVE: "A+",
  A_NEGATIVE: "A-",
  B_POSITIVE: "B+",
  B_NEGATIVE: "B-",
  AB_POSITIVE: "AB+",
  AB_NEGATIVE: "AB-",
  O_POSITIVE: "O+",
  O_NEGATIVE: "O-",
};

const MTS_BADGES = {
  RED: {
    label: "Emergência",
    tag: "bg-red-950/80 text-red-300 border-red-800/70",
    bar: "bg-red-500",
  },
  ORANGE: {
    label: "Muito Urgente",
    tag: "bg-orange-950/80 text-orange-300 border-orange-800/70",
    bar: "bg-orange-500",
  },
  YELLOW: {
    label: "Urgente",
    tag: "bg-amber-950/80 text-amber-300 border-amber-800/70",
    bar: "bg-amber-400",
  },
  GREEN: {
    label: "Pouco Urgente",
    tag: "bg-emerald-950/80 text-emerald-300 border-emerald-800/70",
    bar: "bg-emerald-500",
  },
  BLUE: {
    label: "Não Urgente",
    tag: "bg-sky-950/80 text-sky-300 border-sky-800/70",
    bar: "bg-sky-500",
  },
};

const SEVERITY_ORDER = {
  RED: 1,
  ORANGE: 2,
  YELLOW: 3,
  GREEN: 4,
  BLUE: 5,
};

const compareAlphabetical = (a, b) =>
  String(a || "")
    .trim()
    .localeCompare(String(b || "").trim(), "pt-BR", {
      sensitivity: "base",
      numeric: true,
    });

const sortCaresBySeverity = (list) =>
  [...list].sort((a, b) => {
    const rankA = SEVERITY_ORDER[a.mtsClassification] ?? 99;
    const rankB = SEVERITY_ORDER[b.mtsClassification] ?? 99;
    if (rankA !== rankB) return rankA - rankB;

    const dateA = a.createdAt ? new Date(a.createdAt).getTime() : 0;
    const dateB = b.createdAt ? new Date(b.createdAt).getTime() : 0;
    if (dateA !== dateB) return dateB - dateA;

    return Number(b.id || 0) - Number(a.id || 0);
  });

const resolveRecordPersonName = (record, personsList = []) => {
  if (record?.person?.name) return record.person.name;
  if (record?.personName) return record.personName;
  const pId = record?.person?.id ?? record?.personId;
  const found = personsList.find((p) => String(p.id) === String(pId));
  return found ? found.name : `Paciente #${pId ?? "?"}`;
};

const fetchAdminDatasets = async () => {
  const [personsRes, medsRes, caresRes] = await Promise.allSettled([
    getAdminPersons(),
    getAdminMedicines(),
    getAdminMedicalCares(),
  ]);

  const errors = [];

  const safePersons =
    personsRes.status === "fulfilled" && Array.isArray(personsRes.value)
      ? personsRes.value
      : [];
  if (personsRes.status === "rejected") {
    errors.push(`Pessoas: ${personsRes.reason?.message || "erro"}`);
  }

  const safeMeds =
    medsRes.status === "fulfilled" && Array.isArray(medsRes.value)
      ? medsRes.value
      : [];
  if (medsRes.status === "rejected") {
    errors.push(`Medicamentos: ${medsRes.reason?.message || "erro"}`);
  }

  const safeCares =
    caresRes.status === "fulfilled" && Array.isArray(caresRes.value)
      ? sortCaresBySeverity(caresRes.value)
      : [];
  if (caresRes.status === "rejected") {
    errors.push(`Atendimentos: ${caresRes.reason?.message || "erro"}`);
  }

  let safeRecords = [];
  try {
    const recordsData = await getAdminRecords(safePersons);
    safeRecords = Array.isArray(recordsData) ? recordsData : [];
  } catch (err) {
    errors.push(`Prontuários: ${err.message}`);
  }

  return { safePersons, safeMeds, safeCares, safeRecords, errors };
};

export function AdminDashboard() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const [activeTab, setActiveTab] = useState("cares");
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [successMsg, setSuccessMsg] = useState("");
  const [search, setSearch] = useState("");
  const [showMedicineForm, setShowMedicineForm] = useState(false);

  const [persons, setPersons] = useState([]);
  const [records, setRecords] = useState([]);
  const [medicines, setMedicines] = useState([]);
  const [cares, setCares] = useState([]);

  const [medicineForm, setMedicineForm] = useState({
    name: "",
    manufacturer: "",
    batchNumber: "",
    expiresAt: "",
  });

  useEffect(() => {
    let isMounted = true;

    fetchAdminDatasets().then(
      ({ safePersons, safeMeds, safeCares, safeRecords, errors }) => {
        if (!isMounted) return;
        setPersons(safePersons);
        setMedicines(safeMeds);
        setCares(safeCares);
        setRecords(safeRecords);
        if (errors.length > 0) setError(errors.join(" | "));
        setIsLoading(false);
      }
    );

    return () => {
      isMounted = false;
    };
  }, []);

  const handleRefresh = async () => {
    setIsLoading(true);
    setError("");
    const { safePersons, safeMeds, safeCares, safeRecords, errors } =
      await fetchAdminDatasets();
    setPersons(safePersons);
    setMedicines(safeMeds);
    setCares(safeCares);
    setRecords(safeRecords);
    if (errors.length > 0) setError(errors.join(" | "));
    setIsLoading(false);
  };

  const handleTabChange = (tab) => {
    setActiveTab(tab);
    setSearch("");
    setShowMedicineForm(false);
    setError("");
    setSuccessMsg("");
  };

  const handleCreateMedicine = async (e) => {
    e.preventDefault();
    if (!medicineForm.name.trim()) return;

    setIsSubmitting(true);
    setError("");
    try {
      const created = await createAdminMedicine(medicineForm);
      setMedicines((prev) => [created, ...prev]);
      setMedicineForm({
        name: "",
        manufacturer: "",
        batchNumber: "",
        expiresAt: "",
      });
      setShowMedicineForm(false);
      setSuccessMsg("Medicamento e lote cadastrados com sucesso.");
      setTimeout(() => setSuccessMsg(""), 4000);
    } catch (err) {
      setError(err.message || "Erro ao cadastrar medicamento.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const getRecordPersonName = (record) =>
    resolveRecordPersonName(record, persons);

  const term = search.toLowerCase();

  const filteredPersons = persons
    .filter(
      (p) =>
        p.name?.toLowerCase().includes(term) ||
        p.document?.toLowerCase().includes(term) ||
        p.emergencyContactEmail?.toLowerCase().includes(term)
    )
    .sort((a, b) => compareAlphabetical(a.name, b.name));

  const filteredRecords = records
    .filter((r) => {
      const pName = getRecordPersonName(r).toLowerCase();
      return (
        pName.includes(term) ||
        r.person?.document?.toLowerCase().includes(term) ||
        r.allergies?.toLowerCase().includes(term) ||
        r.comorbidities?.toLowerCase().includes(term) ||
        r.continuousUseMedicines?.toLowerCase().includes(term) ||
        r.generalObservations?.toLowerCase().includes(term)
      );
    })
    .sort((a, b) =>
      compareAlphabetical(getRecordPersonName(a), getRecordPersonName(b))
    );

  const filteredMedicines = medicines
    .filter(
      (m) =>
        m.name?.toLowerCase().includes(term) ||
        m.manufacturer?.toLowerCase().includes(term) ||
        m.batchNumber?.toLowerCase().includes(term)
    )
    .sort((a, b) => compareAlphabetical(a.name, b.name));

  const filteredCares = sortCaresBySeverity(
    cares.filter(
      (c) =>
        c.personName?.toLowerCase().includes(term) ||
        c.location?.toLowerCase().includes(term)
    )
  );

  const inputClass =
    "w-full bg-zinc-950/80 border border-zinc-800 rounded-md px-3 py-2 text-sm text-zinc-100 placeholder-zinc-600 focus:outline-none focus:border-zinc-600 transition-colors";
  const labelClass = "block text-xs font-medium text-zinc-400 mb-1.5";

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100 flex flex-col">
      <header className="sticky top-0 z-10 bg-zinc-950/95 backdrop-blur border-b border-zinc-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-2 h-5 bg-brand-primary rounded-xs" />
            <span className="font-semibold tracking-tight text-base text-zinc-100">
              MedicalField
            </span>
            <span className="px-2 py-0.5 text-[11px] font-mono uppercase tracking-wider bg-zinc-900 text-zinc-300 border border-zinc-700 rounded">
              Admin
            </span>
          </div>

          <div className="flex items-center gap-2.5">
            <div className="px-2.5 py-1 rounded text-xs font-mono flex items-center gap-2 border bg-zinc-900 text-zinc-300 border-zinc-800">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
              Online Direto
            </div>

            <button
              type="button"
              onClick={() => navigate("/dashboard")}
              className="px-2.5 py-1.5 text-xs font-medium text-zinc-300 hover:text-zinc-100 bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 rounded transition-colors"
            >
              Painel Operacional
            </button>

            <div className="h-4 w-px bg-zinc-800 hidden sm:block" />

            <span className="text-xs text-zinc-400 hidden sm:inline truncate max-w-[150px]">
              {user?.sub || "Administrador"}
            </span>

            <button
              onClick={logout}
              className="px-2.5 py-1.5 text-xs text-zinc-400 hover:text-red-300 hover:bg-zinc-900 border border-zinc-800 rounded transition-colors"
            >
              Sair
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-6 flex flex-col gap-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-xl font-semibold tracking-tight text-zinc-100">
              Administração & Base Central
            </h1>
            <p className="text-xs text-zinc-400 mt-0.5">
              Acompanhamento de ocorrências por gravidade, consulta de pacientes e prontuários, e cadastro de medicamentos
            </p>
          </div>

          <button
            type="button"
            onClick={handleRefresh}
            disabled={isLoading}
            className="px-3 py-1.5 text-xs font-medium bg-zinc-900 hover:bg-zinc-800 text-zinc-200 border border-zinc-800 rounded-md transition-colors self-start sm:self-auto"
          >
            {isLoading ? "Atualizando..." : "Atualizar Base"}
          </button>
        </div>

        <section className="grid grid-cols-2 lg:grid-cols-4 border border-zinc-800 rounded-lg bg-zinc-900/40 divide-y lg:divide-y-0 lg:divide-x divide-zinc-800">
          <div className="p-4">
            <p className="text-xs text-zinc-400">Atendimentos registrados</p>
            <p className="text-2xl font-semibold font-mono tabular-nums text-zinc-100 mt-1">
              {cares.length}
            </p>
          </div>

          <div className="p-4">
            <p className="text-xs text-zinc-400">Pessoas cadastradas</p>
            <p className="text-2xl font-semibold font-mono tabular-nums text-zinc-100 mt-1">
              {persons.length}
            </p>
          </div>

          <div className="p-4">
            <p className="text-xs text-zinc-400">Prontuários ativos</p>
            <p className="text-2xl font-semibold font-mono tabular-nums text-zinc-100 mt-1">
              {records.length}
            </p>
          </div>

          <div className="p-4">
            <p className="text-xs text-zinc-400">Medicamentos / Lotes</p>
            <p className="text-2xl font-semibold font-mono tabular-nums text-zinc-100 mt-1">
              {medicines.length}
            </p>
          </div>
        </section>

        {error && (
          <div className="px-3.5 py-2.5 bg-red-950/60 border border-red-800/70 rounded-md text-red-300 text-xs">
            {error}
          </div>
        )}

        {successMsg && (
          <div className="px-3.5 py-2.5 bg-emerald-950/60 border border-emerald-800/70 rounded-md text-emerald-300 text-xs">
            {successMsg}
          </div>
        )}

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-zinc-800 pb-4">
          <div className="flex flex-wrap items-center gap-1.5">
            {[
              { id: "cares", label: "Atendimentos", count: cares.length },
              { id: "persons", label: "Pessoas", count: persons.length },
              { id: "records", label: "Prontuários", count: records.length },
              { id: "medicines", label: "Medicamentos", count: medicines.length },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => handleTabChange(tab.id)}
                className={`px-3.5 py-2 rounded-md text-xs font-medium flex items-center gap-2 transition-colors ${
                  activeTab === tab.id
                    ? "bg-zinc-800 text-zinc-100 border border-zinc-700"
                    : "bg-zinc-900/40 text-zinc-400 hover:text-zinc-200 border border-zinc-800/80"
                }`}
              >
                <span>{tab.label}</span>
                <span className="font-mono text-[11px] text-zinc-500">
                  {tab.count}
                </span>
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2.5">
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Filtrar registros..."
              className="w-full sm:w-64 bg-zinc-900/70 border border-zinc-800 rounded-md px-3 py-1.5 text-xs text-zinc-100 placeholder-zinc-500 focus:outline-none focus:border-zinc-600 transition-colors"
            />

            {activeTab === "medicines" && (
              <button
                type="button"
                onClick={() => setShowMedicineForm((prev) => !prev)}
                className="px-3.5 py-1.5 text-xs font-medium bg-brand-primary hover:bg-brand-hover text-white rounded-md whitespace-nowrap transition-colors"
              >
                {showMedicineForm ? "Fechar Formulário" : "+ Novo Medicamento"}
              </button>
            )}
          </div>
        </div>

        {showMedicineForm && activeTab === "medicines" && (
          <form
            onSubmit={handleCreateMedicine}
            className="border border-zinc-800 rounded-lg bg-zinc-900/50 p-5 flex flex-col gap-4"
          >
            <div className="border-b border-zinc-800 pb-3">
              <h2 className="text-sm font-medium text-zinc-200">
                Cadastrar Medicamento / Lote
              </h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div>
                <label className={labelClass}>Nome do medicamento *</label>
                <input
                  type="text"
                  required
                  value={medicineForm.name}
                  onChange={(e) =>
                    setMedicineForm({ ...medicineForm, name: e.target.value })
                  }
                  placeholder="Ex: Adrenalina 1mg/mL"
                  className={inputClass}
                />
              </div>

              <div>
                <label className={labelClass}>Fabricante</label>
                <input
                  type="text"
                  value={medicineForm.manufacturer}
                  onChange={(e) =>
                    setMedicineForm({
                      ...medicineForm,
                      manufacturer: e.target.value,
                    })
                  }
                  placeholder="Ex: Hipolabor"
                  className={inputClass}
                />
              </div>

              <div>
                <label className={labelClass}>Número do lote</label>
                <input
                  type="text"
                  value={medicineForm.batchNumber}
                  onChange={(e) =>
                    setMedicineForm({
                      ...medicineForm,
                      batchNumber: e.target.value,
                    })
                  }
                  placeholder="Ex: L2026-88A"
                  className={`${inputClass} font-mono`}
                />
              </div>

              <div>
                <label className={labelClass}>Data de validade</label>
                <input
                  type="date"
                  value={medicineForm.expiresAt}
                  onChange={(e) =>
                    setMedicineForm({
                      ...medicineForm,
                      expiresAt: e.target.value,
                    })
                  }
                  className={`${inputClass} font-mono`}
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setShowMedicineForm(false)}
                className="px-3.5 py-2 text-xs font-medium bg-zinc-900 hover:bg-zinc-800 text-zinc-300 border border-zinc-800 rounded-md"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={isSubmitting}
                className="px-4 py-2 text-xs font-medium bg-brand-primary hover:bg-brand-hover text-white rounded-md disabled:opacity-50"
              >
                {isSubmitting ? "Salvando..." : "Salvar Medicamento"}
              </button>
            </div>
          </form>
        )}

        <section className="border border-zinc-800 rounded-lg bg-zinc-900/30 overflow-hidden flex-1 flex flex-col">
          {isLoading ? (
            <div className="py-14 text-center text-xs font-mono text-zinc-500">
              Carregando base de dados...
            </div>
          ) : activeTab === "cares" ? (
            filteredCares.length === 0 ? (
              <div className="py-14 text-center text-sm text-zinc-400">
                Nenhum atendimento encontrado.
              </div>
            ) : (
              <div className="divide-y divide-zinc-800/80">
                <div className="hidden lg:grid lg:grid-cols-12 px-4 py-2 text-[11px] font-mono uppercase tracking-wider text-zinc-500 bg-zinc-950/40">
                  <div className="col-span-4">Paciente / Local</div>
                  <div className="col-span-3">Triagem MTS</div>
                  <div className="col-span-4">Sinais Vitais</div>
                  <div className="col-span-1 text-right">Ficha</div>
                </div>
                {filteredCares.map((care) => {
                  const badge = MTS_BADGES[care.mtsClassification] || {
                    label: care.mtsClassification || "Sem Triagem",
                    tag: "bg-zinc-800 text-zinc-300 border-zinc-700",
                    bar: "bg-zinc-600",
                  };

                  return (
                    <div
                      key={care.id}
                      onClick={() =>
                        navigate(`/atendimento/${care.id}`, {
                          state: { fromAdmin: true },
                        })
                      }
                      className="relative grid grid-cols-1 lg:grid-cols-12 items-center gap-3 lg:gap-4 px-4 py-3.5 hover:bg-zinc-900/80 cursor-pointer transition-colors"
                    >
                      <span
                        className={`absolute left-0 top-0 bottom-0 w-1 ${badge.bar}`}
                      />
                      <div className="lg:col-span-4 pl-1.5">
                        <p className="text-sm font-medium text-zinc-100">
                          {care.personName || "Paciente Não Identificado"}
                        </p>
                        <p className="text-xs text-zinc-400 mt-0.5 truncate">
                          {care.location}
                        </p>
                      </div>
                      <div className="lg:col-span-3">
                        <span
                          className={`inline-flex items-center px-2 py-0.5 text-xs font-medium rounded border ${badge.tag}`}
                        >
                          {badge.label}
                        </span>
                      </div>
                      <div className="lg:col-span-4 grid grid-cols-4 gap-2 text-xs font-mono tabular-nums">
                        <div>
                          <span className="text-[10px] text-zinc-500 block">
                            PA
                          </span>
                          <span className="text-zinc-200">
                            {care.bloodPressure || "--"}
                          </span>
                        </div>
                        <div>
                          <span className="text-[10px] text-zinc-500 block">
                            FC
                          </span>
                          <span className="text-zinc-200">
                            {care.heartRate ? `${care.heartRate} bpm` : "--"}
                          </span>
                        </div>
                        <div>
                          <span className="text-[10px] text-zinc-500 block">
                            SpO₂
                          </span>
                          <span className="text-zinc-200">
                            {care.o2Sat ? `${care.o2Sat}%` : "--"}
                          </span>
                        </div>
                        <div>
                          <span className="text-[10px] text-zinc-500 block">
                            GCS
                          </span>
                          <span className="text-zinc-200">
                            {care.glasgowScale || "--"}
                          </span>
                        </div>
                      </div>
                      <div className="hidden lg:block lg:col-span-1 text-right text-xs text-zinc-500">
                        Abrir →
                      </div>
                    </div>
                  );
                })}
              </div>
            )
          ) : activeTab === "persons" ? (
            filteredPersons.length === 0 ? (
              <div className="py-14 text-center text-sm text-zinc-400">
                Nenhuma pessoa encontrada.
              </div>
            ) : (
              <div className="divide-y divide-zinc-800/80">
                <div className="hidden lg:grid lg:grid-cols-12 px-4 py-2 text-[11px] font-mono uppercase tracking-wider text-zinc-500 bg-zinc-950/40">
                  <div className="col-span-4">Nome</div>
                  <div className="col-span-2">Gênero</div>
                  <div className="col-span-3">Documento</div>
                  <div className="col-span-3">Contato de Emergência</div>
                </div>
                {filteredPersons.map((p) => (
                  <div
                    key={p.id}
                    className="grid grid-cols-1 lg:grid-cols-12 items-center gap-2 lg:gap-4 px-4 py-3.5 hover:bg-zinc-900/50 transition-colors"
                  >
                    <div className="lg:col-span-4 flex items-baseline gap-2.5">
                      <span className="text-xs font-mono text-zinc-500">
                        #{p.id}
                      </span>
                      <span className="text-sm font-medium text-zinc-100">
                        {p.name}
                      </span>
                    </div>
                    <div className="lg:col-span-2 text-xs font-mono text-zinc-400">
                      {p.gender || "--"}
                    </div>
                    <div className="lg:col-span-3 text-xs font-mono text-zinc-300">
                      {p.document || "--"}
                    </div>
                    <div className="lg:col-span-3 text-xs text-zinc-400 truncate">
                      {p.emergencyContactEmail || "--"}
                    </div>
                  </div>
                ))}
              </div>
            )
          ) : activeTab === "records" ? (
            filteredRecords.length === 0 ? (
              <div className="py-14 text-center text-sm text-zinc-400">
                Nenhum prontuário encontrado.
              </div>
            ) : (
              <div className="divide-y divide-zinc-800/80">
                <div className="hidden lg:grid lg:grid-cols-12 px-4 py-2 text-[11px] font-mono uppercase tracking-wider text-zinc-500 bg-zinc-950/40">
                  <div className="col-span-3">Paciente / Registro</div>
                  <div className="col-span-1">Tipo Sang.</div>
                  <div className="col-span-2">Alergias</div>
                  <div className="col-span-2">Comorbidades</div>
                  <div className="col-span-2">Uso Contínuo</div>
                  <div className="col-span-2">Observações Gerais</div>
                </div>
                {filteredRecords.map((r) => (
                  <div
                    key={r.id || r.person?.id || r.personId}
                    className="grid grid-cols-1 lg:grid-cols-12 items-start gap-2.5 lg:gap-4 px-4 py-3.5 hover:bg-zinc-900/50 transition-colors"
                  >
                    <div className="lg:col-span-3">
                      <p className="text-sm font-medium text-zinc-100">
                        {getRecordPersonName(r)}
                      </p>
                      <div className="flex flex-wrap items-center gap-2 mt-0.5 text-[11px] font-mono text-zinc-500">
                        {r.person?.document && (
                          <span>Doc: {r.person.document}</span>
                        )}
                      </div>
                    </div>

                    <div className="lg:col-span-1">
                      <span className="lg:hidden text-[10px] font-mono uppercase text-zinc-500 block mb-0.5">
                        Tipo Sanguíneo
                      </span>
                      {r.bloodType ? (
                        <span className="inline-flex items-center px-2 py-0.5 text-xs font-mono font-semibold rounded bg-red-950/80 text-red-300 border border-red-800/70">
                          {BLOOD_LABELS[r.bloodType] || r.bloodType}
                        </span>
                      ) : (
                        <span className="text-xs font-mono text-zinc-600">
                          --
                        </span>
                      )}
                    </div>

                    <div className="lg:col-span-2 text-xs">
                      <span className="lg:hidden text-[10px] font-mono uppercase text-zinc-500 block mb-0.5">
                        Alergias
                      </span>
                      <span
                        className={
                          r.allergies
                            ? "text-red-300 font-medium"
                            : "text-zinc-500"
                        }
                      >
                        {r.allergies || "Nenhuma relatada"}
                      </span>
                    </div>

                    <div className="lg:col-span-2 text-xs text-zinc-300">
                      <span className="lg:hidden text-[10px] font-mono uppercase text-zinc-500 block mb-0.5">
                        Comorbidades
                      </span>
                      {r.comorbidities || (
                        <span className="text-zinc-500">Nenhuma</span>
                      )}
                    </div>

                    <div className="lg:col-span-2 text-xs text-zinc-300">
                      <span className="lg:hidden text-[10px] font-mono uppercase text-zinc-500 block mb-0.5">
                        Medicações de Uso Contínuo
                      </span>
                      {r.continuousUseMedicines || (
                        <span className="text-zinc-500">Nenhuma</span>
                      )}
                    </div>

                    <div className="lg:col-span-2 text-xs text-zinc-400">
                      <span className="lg:hidden text-[10px] font-mono uppercase text-zinc-500 block mb-0.5">
                        Observações Gerais
                      </span>
                      {r.generalObservations || (
                        <span className="text-zinc-600">--</span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )
          ) : filteredMedicines.length === 0 ? (
            <div className="py-14 text-center text-sm text-zinc-400">
              Nenhum medicamento encontrado.
            </div>
          ) : (
            <div className="divide-y divide-zinc-800/80">
              <div className="hidden lg:grid lg:grid-cols-12 px-4 py-2 text-[11px] font-mono uppercase tracking-wider text-zinc-500 bg-zinc-950/40">
                <div className="col-span-5">Medicamento</div>
                <div className="col-span-3">Fabricante</div>
                <div className="col-span-2">Lote</div>
                <div className="col-span-2 text-right">Validade</div>
              </div>
              {filteredMedicines.map((m) => (
                <div
                  key={m.id}
                  className="grid grid-cols-1 lg:grid-cols-12 items-center gap-2 lg:gap-4 px-4 py-3.5 hover:bg-zinc-900/50 transition-colors"
                >
                  <div className="lg:col-span-5 flex items-baseline gap-2.5">
                    <span className="text-xs font-mono text-zinc-500">
                      #{m.id}
                    </span>
                    <span className="text-sm font-medium text-zinc-100">
                      {m.name}
                    </span>
                  </div>
                  <div className="lg:col-span-3 text-xs text-zinc-300">
                    {m.manufacturer || "--"}
                  </div>
                  <div className="lg:col-span-2 text-xs font-mono text-zinc-300">
                    {m.batchNumber || "--"}
                  </div>
                  <div className="lg:col-span-2 text-xs font-mono text-zinc-400 lg:text-right">
                    {m.expiresAt
                      ? new Date(m.expiresAt).toLocaleDateString("pt-BR")
                      : "--"}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </main>
    </div>
  );
}