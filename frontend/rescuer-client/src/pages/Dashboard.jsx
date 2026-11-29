import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../hooks/useAuth";
import { getAllMedicalCares } from "../services/MedicalCareService";

const MTS_BADGES = {
  RED: { label: "Emergência", style: "bg-red-500/20 text-red-400 border-red-500/40" },
  ORANGE: { label: "Muito Urgente", style: "bg-orange-500/20 text-orange-400 border-orange-500/40" },
  YELLOW: { label: "Urgente", style: "bg-yellow-500/20 text-yellow-300 border-yellow-500/40" },
  GREEN: { label: "Pouco Urgente", style: "bg-emerald-500/20 text-emerald-400 border-emerald-500/40" },
  BLUE: { label: "Não Urgente", style: "bg-blue-500/20 text-blue-400 border-blue-500/40" },
};

export function Dashboard() {
  const { user, logout, isSyncingOfflineData } = useAuth();
  const navigate = useNavigate();

  const [cares, setCares] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const [isOnline, setIsOnline] = useState(navigator.onLine);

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



  const criticalCount = cares.filter(
    (c) => c.mtsClassification === "RED" || c.mtsClassification === "ORANGE"
  ).length;



  return (
    <div className="min-h-screen bg-slate-950 text-brand-text flex flex-col">
      <header className="bg-brand-surface border-b border-slate-800 px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-4">
          <h1 className="font-sans text-2xl font-black text-brand-primary">
            Medical<span className="text-brand-text">Field</span>
          </h1>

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
            {isOnline ? "ONLINE" : "MODO OFFLINE"}
          </span>
          
          {isSyncingOfflineData && (
            <span className="text-xs font-mono text-brand-primary animate-pulse">
              SINCRONIZANDO BASE...
            </span>
          )}
        </div>

        <div className="flex items-center gap-4">
          <div className="text-right hidden sm:block">
            <p className="text-xs font-mono text-slate-400">SOCORRISTA ATIVO</p>
            <p className="text-sm font-semibold">{user?.sub || "Plantonista"}</p>
          </div>

          <button
            onClick={logout}
            className="px-3 py-2 text-xs font-mono uppercase bg-slate-900 hover:bg-red-500/20 hover:text-red-400 border border-slate-700 rounded-lg transition-all"
          >
            Encerrar Plantão
          </button>
        </div>
      </header>

      <main className="flex-1 max-w-6xl w-full mx-auto p-6 flex flex-col gap-6">
        <section className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <button
            onClick={() => navigate("/atendimento/novo")}
            className="bg-brand-primary hover:bg-brand-hover text-white p-4 rounded-xl font-bold shadow-lg shadow-brand-primary/20 flex items-center justify-between transition-all active:scale-[0.99]"
          >
            <span>+ Novo Atendimento</span>
            <span className="font-mono text-xs bg-black/20 px-2 py-1 rounded">TRIAGEM</span>
          </button>

          <button
            onClick={() => navigate("/pessoas")}
            className="bg-brand-surface hover:bg-slate-800/80 border border-slate-700/60 p-4 rounded-xl font-semibold flex items-center justify-between transition-all"
          >
            <span>Pacientes & Prontuários</span>
            <span className="font-mono text-xs text-slate-400">BUSCAR</span>
          </button>

          <button
            onClick={() => navigate("/medicamentos")}
            className="bg-brand-surface hover:bg-slate-800/80 border border-slate-700/60 p-4 rounded-xl font-semibold flex items-center justify-between transition-all"
          >
            <span>Farmácia & Lotes</span>
            <span className="font-mono text-xs text-slate-400">ESTOQUE</span>
          </button>
        </section>



        <section className="grid grid-cols-2 sm:grid-cols-3 gap-4">
          <div className="bg-brand-surface border border-slate-800 p-4 rounded-xl">
            <p className="text-xs font-mono text-slate-400 uppercase">Total de Atendimentos</p>
            <p className="text-3xl font-black mt-1">{cares.length}</p>
          </div>

          <div className="bg-brand-surface border border-slate-800 p-4 rounded-xl">
            <p className="text-xs font-mono text-red-400 uppercase">Críticos (Vermelho/Laranja)</p>
            <p className="text-3xl font-black text-red-400 mt-1">{criticalCount}</p>
          </div>

          <div className="bg-brand-surface border border-slate-800 p-4 rounded-xl col-span-2 sm:col-span-1">
            <p className="text-xs font-mono text-slate-400 uppercase">Fila Offline Pendente</p>
            <p className="text-3xl font-black text-amber-400 mt-1">0</p>
          </div>
        </section>



        <section className="bg-brand-surface border border-slate-800 rounded-2xl p-6 flex-1">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-bold">Atendimentos Registrados</h2>
            <span className="text-xs font-mono text-slate-400">ORDEM CRONOLÓGICA</span>
          </div>

          {error && (
            <div className="p-3 mb-4 bg-red-500/10 border border-red-500/30 rounded-lg text-red-400 text-xs font-mono">
              {error}
            </div>
          )}

          {isLoading ? (
            <p className="text-sm font-mono text-slate-400 py-8 text-center">
              Carregando ocorrências...
            </p>
          ) : cares.length === 0 ? (
            <div className="text-center py-12 border border-dashed border-slate-700 rounded-xl">
              <p className="text-slate-400 text-sm">Nenhum atendimento registrado neste plantão.</p>
              <button
                onClick={() => navigate("/atendimento/novo")}
                className="mt-3 text-xs font-mono text-brand-primary underline"
              >
                Iniciar primeiro registro
              </button>
            </div>
          ) : (
            <div className="flex flex-col gap-3">
              {cares.map((care) => {
                const badge = MTS_BADGES[care.mtsClassification] || {
                  label: care.mtsClassification || "Sem Triagem",
                  style: "bg-slate-800 text-slate-300 border-slate-700",
                };

                return (
                  <div
                    key={care.id}
                    onClick={() => navigate(`/atendimento/${care.id}`)}
                    className="bg-slate-900/70 hover:bg-slate-900 border border-slate-800 p-4 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-4 cursor-pointer transition-all"
                  >
                    <div>
                      <div className="flex items-center gap-2.5">
                        <span className={`px-2 py-0.5 text-xs font-mono rounded border ${badge.style}`}>
                          {badge.label}
                        </span>
                        <h3 className="font-bold text-base">
                          {care.personName || "Paciente Não Identificado"}
                        </h3>
                      </div>
                      <p className="text-xs text-slate-400 mt-1">
                        Local: <span className="text-slate-300">{care.location}</span>
                      </p>
                    </div>

                    <div className="flex items-center gap-4 text-xs font-mono bg-slate-950/60 px-3 py-2 rounded-lg border border-slate-800/80">
                      <div>
                        <span className="text-slate-500 block">PA</span>
                        <span>{care.bloodPressure || "--"}</span>
                      </div>
                      <div>
                        <span className="text-slate-500 block">FC</span>
                        <span>{care.heartRate ? `${care.heartRate} bpm` : "--"}</span>
                      </div>
                      <div>
                        <span className="text-slate-500 block">SpO₂</span>
                        <span>{care.o2Sat ? `${care.o2Sat}%` : "--"}</span>
                      </div>
                      <div>
                        <span className="text-slate-500 block">GLASGOW</span>
                        <span>{care.glasgowScale || "--"}</span>
                      </div>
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