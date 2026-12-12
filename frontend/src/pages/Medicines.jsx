import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { getAllMedicines } from "../services/medicineService";
import { isAppOnline } from "../utils/networkStatus";

const compareAlphabetical = (a, b) =>
  String(a || "")
    .trim()
    .localeCompare(String(b || "").trim(), "pt-BR", {
      sensitivity: "base",
      numeric: true,
    });

export function Medicines() {
  const navigate = useNavigate();

  const [medicines, setMedicines] = useState([]);
  const [search, setSearch] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const [isOnline, setIsOnline] = useState(isAppOnline());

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
    const loadMedicines = async () => {
      try {
        const data = await getAllMedicines();
        setMedicines(Array.isArray(data) ? data : []);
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
        label: "Vencido",
        tag: "bg-red-950/80 text-red-300 border-red-800/70",
        bar: "bg-red-500",
      };
    }
    if (diffDays <= 30) {
      return {
        label: `Vence em ${diffDays}d`,
        tag: "bg-amber-950/80 text-amber-300 border-amber-800/70",
        bar: "bg-amber-400",
      };
    }
    return {
      label: "Válido",
      tag: "bg-emerald-950/80 text-emerald-300 border-emerald-800/70",
      bar: "bg-emerald-500",
    };
  };

  const filteredMedicines = medicines
    .filter((med) => {
      const term = search.toLowerCase();
      return (
        med.name?.toLowerCase().includes(term) ||
        med.manufacturer?.toLowerCase().includes(term) ||
        med.batchNumber?.toLowerCase().includes(term)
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
                Farmácia & Lotes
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
              Controle de Medicamentos
            </h1>
            <p className="text-xs text-zinc-400 mt-0.5">
              Consulta de fármacos disponíveis, fabricantes e validade dos lotes
            </p>
          </div>

          <div className="w-full sm:w-96">
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Filtrar por medicamento, fabricante ou lote..."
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
              Inventário em Viatura / Base
            </h2>
            <span className="text-xs font-mono text-zinc-500">
              {filteredMedicines.length}{" "}
              {filteredMedicines.length === 1 ? "item" : "itens"}
            </span>
          </div>

          {isLoading ? (
            <div className="py-12 text-center text-xs font-mono text-zinc-500">
              Carregando medicamentos...
            </div>
          ) : filteredMedicines.length === 0 ? (
            <div className="py-14 px-4 text-center">
              <p className="text-sm text-zinc-400">
                Nenhum medicamento encontrado.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-zinc-800/80">
              <div className="hidden lg:grid lg:grid-cols-12 px-4 py-2 text-[11px] font-mono uppercase tracking-wider text-zinc-500 bg-zinc-950/40">
                <div className="col-span-5">Medicamento</div>
                <div className="col-span-3">Fabricante</div>
                <div className="col-span-2">Lote / Validade</div>
                <div className="col-span-2 text-right">Status</div>
              </div>

              {filteredMedicines.map((med) => {
                const expStatus = getExpirationStatus(med.expiresAt);

                return (
                  <div
                    key={med.id}
                    className="relative grid grid-cols-1 lg:grid-cols-12 items-center gap-3 lg:gap-4 px-4 py-3.5 hover:bg-zinc-900/60 transition-colors"
                  >
                    <span
                      className={`absolute left-0 top-0 bottom-0 w-1 ${
                        expStatus ? expStatus.bar : "bg-zinc-700"
                      }`}
                    />

                    <div className="lg:col-span-5 pl-1.5 flex items-baseline gap-2.5">
                      <span className="text-xs font-mono text-zinc-500">
                        #{med.id}
                      </span>
                      <p className="text-sm font-medium text-zinc-100">
                        {med.name}
                      </p>
                    </div>

                    <div className="lg:col-span-3 pl-1.5 lg:pl-0">
                      <span className="text-[10px] font-mono uppercase text-zinc-500 lg:hidden block">
                        Fabricante
                      </span>
                      <p className="text-xs text-zinc-300">
                        {med.manufacturer || "--"}
                      </p>
                    </div>

                    <div className="lg:col-span-2 grid grid-cols-2 lg:grid-cols-1 gap-2 lg:gap-0.5 text-xs font-mono tabular-nums bg-zinc-950/60 lg:bg-transparent p-2 lg:p-0 rounded border border-zinc-800/60 lg:border-0">
                      <div>
                        <span className="text-[10px] text-zinc-500 lg:hidden block">
                          Lote
                        </span>
                        <span className="text-zinc-200">
                          {med.batchNumber || "--"}
                        </span>
                      </div>
                      <div>
                        <span className="text-[10px] text-zinc-500 lg:hidden block">
                          Validade
                        </span>
                        <span className="text-zinc-400">
                          {med.expiresAt
                            ? new Date(med.expiresAt).toLocaleDateString("pt-BR")
                            : "--"}
                        </span>
                      </div>
                    </div>

                    <div className="lg:col-span-2 pl-1.5 lg:pl-0 lg:text-right">
                      {expStatus ? (
                        <span
                          className={`inline-flex items-center px-2 py-0.5 text-xs font-medium rounded border ${expStatus.tag}`}
                        >
                          {expStatus.label}
                        </span>
                      ) : (
                        <span className="text-xs font-mono text-zinc-600">
                          --
                        </span>
                      )}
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