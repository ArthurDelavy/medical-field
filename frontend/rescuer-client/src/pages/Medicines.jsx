import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { getAllMedicines } from "../services/MedicineService";

export function Medicines() {
  const navigate = useNavigate();

  const [medicines, setMedicines] = useState([]);
  const [search, setSearch] = useState("");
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
    const loadMedicines = async () => {
      try {
        const data = await getAllMedicines();
        setMedicines(data);
      } catch (err) {
        setError(err.message || "Não foi possível carregar os medicamentos.");
        console.error(err);
      } finally {
        setIsLoading(false);
      }
    };

    loadMedicines();
  }, []);

  const getExpirationStatus = (expiresAt) => {
    if (!expiresAt) return null;
    const today = new Date();
    const expDate = new Date(expiresAt);
    const diffDays = Math.ceil((expDate - today) / (1000 * 60 * 60 * 24));

    if (diffDays < 0) {
      return {
        label: "VENCIDO",
        style: "bg-red-500/20 text-red-400 border-red-500/40",
      };
    }
    if (diffDays <= 30) {
      return {
        label: `VENCE EM ${diffDays}D`,
        style: "bg-amber-500/20 text-amber-300 border-amber-500/40",
      };
    }
    return {
      label: "VÁLIDO",
      style: "bg-emerald-500/10 text-emerald-400 border-emerald-500/30",
    };
  };

  const filteredMedicines = medicines.filter((med) => {
    const term = search.toLowerCase();
    return (
      med.name?.toLowerCase().includes(term) ||
      med.manufacturer?.toLowerCase().includes(term) ||
      med.batchNumber?.toLowerCase().includes(term)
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
            Farmácia <span className="text-brand-primary">& Lotes</span>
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
            placeholder="Buscar por medicamento, fabricante ou lote..."
            className="flex-1 bg-brand-surface border border-slate-700/80 rounded-xl px-4 py-3 text-sm text-brand-text placeholder-slate-500 focus:outline-none focus:border-brand-primary"
          />

          <div className="bg-brand-surface border border-slate-800 px-4 py-3 rounded-xl font-mono text-xs flex items-center justify-between sm:justify-start gap-3">
            <span className="text-slate-400">ITENS LISTADOS:</span>
            <span className="text-base font-bold text-brand-primary">
              {filteredMedicines.length}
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
            Carregando medicamentos...
          </p>
        ) : filteredMedicines.length === 0 ? (
          <div className="text-center py-12 bg-brand-surface border border-dashed border-slate-700 rounded-2xl">
            <p className="text-slate-400 text-sm">
              Nenhum medicamento encontrado.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filteredMedicines.map((med) => {
              const expStatus = getExpirationStatus(med.expiresAt);

              return (
                <div
                  key={med.id}
                  className="bg-brand-surface border border-slate-800 hover:border-slate-700 p-5 rounded-2xl flex flex-col justify-between gap-4 transition-all"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <span className="text-[11px] font-mono text-slate-500">
                        #{med.id}
                      </span>
                      <h2 className="font-bold text-lg text-brand-text">
                        {med.name}
                      </h2>
                      <p className="text-xs text-slate-400 mt-0.5">
                        Fabricante:{" "}
                        <span className="text-slate-200">
                          {med.manufacturer || "--"}
                        </span>
                      </p>
                    </div>

                    {expStatus && (
                      <span
                        className={`px-2 py-0.5 text-[11px] font-mono rounded border whitespace-nowrap ${expStatus.style}`}
                      >
                        {expStatus.label}
                      </span>
                    )}
                  </div>

                  <div className="grid grid-cols-2 gap-3 text-xs font-mono bg-slate-900/80 p-3 rounded-xl border border-slate-800/80">
                    <div>
                      <span className="text-slate-500 block">LOTE</span>
                      <span className="text-slate-200">
                        {med.batchNumber || "--"}
                      </span>
                    </div>

                    <div>
                      <span className="text-slate-500 block">VALIDADE</span>
                      <span className="text-slate-200">
                        {med.expiresAt
                          ? new Date(med.expiresAt).toLocaleDateString("pt-BR")
                          : "--"}
                      </span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
}