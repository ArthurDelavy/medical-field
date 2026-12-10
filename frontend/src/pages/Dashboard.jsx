import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../hooks/useAuth";
import { getAllMedicalCares } from "../services/medicalCareService";
import { isAppOnline, isForceOffline, setForceOffline } from "../utils/networkStatus";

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

export function Dashboard() {
  const { user, logout, isSyncingOfflineData } = useAuth();
  const navigate = useNavigate();

  const [cares, setCares] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const [isOnline, setIsOnline] = useState(isAppOnline());
  const [syncPaused, setSyncPaused] = useState(isForceOffline());

  useEffect(() => {
    const updateNetworkState = () => {
      setIsOnline(isAppOnline());
      setSyncPaused(isForceOffline());
    };

    window.addEventListener("online", updateNetworkState);
    window.addEventListener("offline", updateNetworkState);
    window.addEventListener("network-mode-changed", updateNetworkState);

    return () => {
      window.removeEventListener("online", updateNetworkState);
      window.removeEventListener("offline", updateNetworkState);
      window.removeEventListener("network-mode-changed", updateNetworkState);
    };
  }, []);

  useEffect(() => {
    const loadDashboardData = async () => {
      try {
        const data = await getAllMedicalCares();
        setCares(data);
      } catch (err) {
        setError("Não foi possível sincronizar os atendimentos com o servidor.");
        console.error(err);
      } finally {
        setIsLoading(false);
      }
    };

    loadDashboardData();
  }, []);

  const handleToggleSync = () => {
    const nextState = !syncPaused;
    setForceOffline(nextState);
    if (!nextState && navigator.onLine) {
      window.dispatchEvent(new Event("online"));
    }
  };

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100 flex flex-col">
      <header className="sticky top-0 z-10 bg-zinc-950/95 backdrop-blur border-b border-zinc-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-4">
          <div className="flex items-center gap-6">
            <div className="flex items-center gap-2.5">
              <div className="w-2 h-5 bg-brand-primary rounded-xs" />
              <span className="font-semibold tracking-tight text-base text-zinc-100">
                MedicalField
              </span>
            </div>

            <nav className="hidden md:flex items-center gap-1 text-sm">
              <button
                onClick={() => navigate("/")}
                className="px-3 py-1.5 rounded-md bg-zinc-900 text-zinc-100 font-medium"
              >
                Ocorrências
              </button>
              <button
                onClick={() => navigate("/pessoas")}
                className="px-3 py-1.5 rounded-md text-zinc-400 hover:text-zinc-100 hover:bg-zinc-900/60 transition-colors"
              >
                Pacientes & Prontuários
              </button>
              <button
                onClick={() => navigate("/medicamentos")}
                className="px-3 py-1.5 rounded-md text-zinc-400 hover:text-zinc-100 hover:bg-zinc-900/60 transition-colors"
              >
                Farmácia & Lotes
              </button>
            </nav>
          </div>

          <div className="flex items-center gap-2.5">
            {isSyncingOfflineData && !syncPaused && (
              <span className="text-xs font-mono text-sky-400 bg-sky-950/60 border border-sky-800/60 px-2.5 py-1 rounded">
                Sincronizando...
              </span>
            )}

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
              {isOnline ? "Online" : syncPaused ? "Sync Pausado" : "Offline"}
            </div>

            <button
              type="button"
              onClick={handleToggleSync}
              className={`px-2.5 py-1 text-xs font-medium rounded border transition-colors ${
                syncPaused
                  ? "bg-amber-950/80 hover:bg-amber-900/80 text-amber-200 border-amber-700/80"
                  : "bg-zinc-900 hover:bg-zinc-800 text-zinc-300 border-zinc-800"
              }`}
            >
              {syncPaused ? "Retomar Sync" : "Pausar Sync"}
            </button>

            <div className="h-4 w-px bg-zinc-800 hidden sm:block" />

            <span className="text-xs text-zinc-400 hidden sm:inline truncate max-w-[160px]">
              {user?.sub || "Plantonista"}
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
              Painel de Plantão
            </h1>
            <p className="text-xs text-zinc-400 mt-0.5">
              Registro e acompanhamento de atendimentos pré-hospitalares
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={() => navigate("/pessoas")}
              className="md:hidden px-3 py-2 text-xs font-medium bg-zinc-900 hover:bg-zinc-800 text-zinc-200 border border-zinc-800 rounded-md transition-colors"
            >
              Pacientes
            </button>
            <button
              onClick={() => navigate("/medicamentos")}
              className="md:hidden px-3 py-2 text-xs font-medium bg-zinc-900 hover:bg-zinc-800 text-zinc-200 border border-zinc-800 rounded-md transition-colors"
            >
              Farmácia
            </button>
            <button
              onClick={() => navigate("/atendimento/novo")}
              className="px-4 py-2 text-sm font-medium bg-brand-primary hover:bg-brand-hover text-white rounded-md transition-colors flex items-center gap-2"
            >
              <span className="text-base leading-none">+</span>
              Novo Atendimento
            </button>
          </div>
        </div>

        <section className="grid grid-cols-1 sm:grid-cols-2 border border-zinc-800 rounded-lg bg-zinc-900/40 divide-y sm:divide-y-0 sm:divide-x divide-zinc-800">
          <div className="p-4">
            <p className="text-xs text-zinc-400">Ocorrências no plantão</p>
            <p className="text-2xl font-semibold font-mono tabular-nums text-zinc-100 mt-1">
              {cares.length}
            </p>
          </div>

          <div className="p-4">
            <p className="text-xs text-zinc-400">Armazenamento local</p>
            <p className="text-sm font-medium text-zinc-200 mt-2">
              {isOnline ? "Sincronizado" : "Fila offline ativa"}
            </p>
          </div>
        </section>

        <section className="border border-zinc-800 rounded-lg bg-zinc-900/30 overflow-hidden flex-1 flex flex-col">
          <div className="px-4 py-3 border-b border-zinc-800 bg-zinc-900/60 flex items-center justify-between">
            <h2 className="text-sm font-medium text-zinc-200">
              Atendimentos Registrados
            </h2>
            <span className="text-xs font-mono text-zinc-500">
              {cares.length} {cares.length === 1 ? "registro" : "registros"}
            </span>
          </div>

          {error && (
            <div className="m-4 px-3.5 py-2.5 bg-red-950/60 border border-red-800/70 rounded-md text-red-300 text-xs">
              {error}
            </div>
          )}

          {isLoading ? (
            <div className="py-12 text-center text-xs font-mono text-zinc-500">
              Carregando ocorrências...
            </div>
          ) : cares.length === 0 ? (
            <div className="py-14 px-4 text-center">
              <p className="text-sm text-zinc-400">
                Nenhum atendimento registrado neste plantão.
              </p>
              <button
                onClick={() => navigate("/atendimento/novo")}
                className="mt-3 px-3.5 py-1.5 text-xs font-medium bg-zinc-900 hover:bg-zinc-800 text-zinc-200 border border-zinc-700 rounded-md transition-colors"
              >
                Iniciar primeiro registro
              </button>
            </div>
          ) : (
            <div className="divide-y divide-zinc-800/80">
              <div className="hidden lg:grid lg:grid-cols-12 px-4 py-2 text-[11px] font-mono uppercase tracking-wider text-zinc-500 bg-zinc-950/40">
                <div className="col-span-4">Paciente / Local</div>
                <div className="col-span-3">Triagem MTS</div>
                <div className="col-span-4">Sinais Vitais</div>
                <div className="col-span-1 text-right">Ação</div>
              </div>

              {cares.map((care) => {
                const badge = MTS_BADGES[care.mtsClassification] || {
                  label: care.mtsClassification || "Sem Triagem",
                  tag: "bg-zinc-800 text-zinc-300 border-zinc-700",
                  bar: "bg-zinc-600",
                };

                return (
                  <div
                    key={care.id}
                    onClick={() => navigate(`/atendimento/${care.id}`)}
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

                    <div className="lg:col-span-4 grid grid-cols-4 gap-2 text-xs font-mono tabular-nums bg-zinc-950/60 lg:bg-transparent p-2 lg:p-0 rounded border border-zinc-800/60 lg:border-0">
                      <div>
                        <span className="text-[10px] text-zinc-500 block">PA</span>
                        <span className="text-zinc-200">{care.bloodPressure || "--"}</span>
                      </div>
                      <div>
                        <span className="text-[10px] text-zinc-500 block">FC</span>
                        <span className="text-zinc-200">
                          {care.heartRate ? `${care.heartRate} bpm` : "--"}
                        </span>
                      </div>
                      <div>
                        <span className="text-[10px] text-zinc-500 block">SpO₂</span>
                        <span className="text-zinc-200">
                          {care.o2Sat ? `${care.o2Sat}%` : "--"}
                        </span>
                      </div>
                      <div>
                        <span className="text-[10px] text-zinc-500 block">GCS</span>
                        <span className="text-zinc-200">{care.glasgowScale || "--"}</span>
                      </div>
                    </div>

                    <div className="hidden lg:block lg:col-span-1 text-right text-xs text-zinc-500">
                      Abrir →
                    </div>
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