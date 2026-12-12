import { useEffect, useState } from "react";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import { openMedicalCarePdf, sendMedicalCareEmail } from "../services/adminService";
import { getMedicalCareById } from "../services/medicalCareService";
import { isAppOnline } from "../utils/networkStatus";

const MTS_BADGES = {
  RED: {
    label: "Vermelho - Emergência",
    tag: "bg-red-950/80 text-red-300 border-red-800/70",
    bar: "bg-red-500",
  },
  ORANGE: {
    label: "Laranja - Muito Urgente",
    tag: "bg-orange-950/80 text-orange-300 border-orange-800/70",
    bar: "bg-orange-500",
  },
  YELLOW: {
    label: "Amarelo - Urgente",
    tag: "bg-amber-950/80 text-amber-300 border-amber-800/70",
    bar: "bg-amber-400",
  },
  GREEN: {
    label: "Verde - Pouco Urgente",
    tag: "bg-emerald-950/80 text-emerald-300 border-emerald-800/70",
    bar: "bg-emerald-500",
  },
  BLUE: {
    label: "Azul - Não Urgente",
    tag: "bg-sky-950/80 text-sky-300 border-sky-800/70",
    bar: "bg-sky-500",
  },
  BLACK: {
    label: "Preto - Óbito / Expectante",
    tag: "bg-zinc-900 text-zinc-300 border-zinc-700",
    bar: "bg-zinc-500",
  },
};

export function MedicalCareDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();

  const fromAdmin = Boolean(location.state?.fromAdmin);

  const [care, setCare] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isGeneratingPdf, setIsGeneratingPdf] = useState(false);
  const [error, setError] = useState("");
  const [isOnline, setIsOnline] = useState(fromAdmin ? true : isAppOnline());

  const [recipientEmail, setRecipientEmail] = useState("");
  const [isSendingEmail, setIsSendingEmail] = useState(false);
  const [emailFeedback, setEmailFeedback] = useState(null);

  useEffect(() => {
    if (fromAdmin) return;

    const updateStatus = () => setIsOnline(isAppOnline());
    window.addEventListener("online", updateStatus);
    window.addEventListener("offline", updateStatus);
    window.addEventListener("network-mode-changed", updateStatus);

    return () => {
      window.removeEventListener("online", updateStatus);
      window.removeEventListener("offline", updateStatus);
      window.removeEventListener("network-mode-changed", updateStatus);
    };
  }, [fromAdmin]);

  useEffect(() => {
    const loadCare = async () => {
      try {
        const data = await getMedicalCareById(id, { bypassOffline: fromAdmin });
        setCare(data);
      } catch (err) {
        setError(err.message || "Não foi possível carregar o atendimento.");
      } finally {
        setIsLoading(false);
      }
    };

    loadCare();
  }, [id, fromAdmin]);

  const handleBack = () => {
    navigate(fromAdmin ? "/admin" : "/dashboard");
  };

  const handleGeneratePdf = async () => {
    setIsGeneratingPdf(true);
    setError("");
    try {
      await openMedicalCarePdf(id);
    } catch (err) {
      setError(err.message || "Erro ao gerar o PDF.");
    } finally {
      setIsGeneratingPdf(false);
    }
  };

  const handleSendEmail = async (e) => {
    e.preventDefault();
    if (!recipientEmail.trim()) return;

    setIsSendingEmail(true);
    setEmailFeedback(null);

    try {
      await sendMedicalCareEmail(id, recipientEmail);
      setEmailFeedback({
        type: "success",
        text: `Relatório enviado para ${recipientEmail.trim()}.`,
      });
      setRecipientEmail("");
    } catch (err) {
      setEmailFeedback({
        type: "error",
        text: err.message || "Erro ao enviar relatório por e-mail.",
      });
    } finally {
      setIsSendingEmail(false);
    }
  };

  const mts = care?.mtsClassification
    ? MTS_BADGES[care.mtsClassification] || {
        label: care.mtsClassification,
        tag: "bg-zinc-800 text-zinc-300 border-zinc-700",
        bar: "bg-zinc-600",
      }
    : null;

  const start = care?.startClassification
    ? MTS_BADGES[care.startClassification] || {
        label: care.startClassification,
        tag: "bg-zinc-800 text-zinc-300 border-zinc-700",
      }
    : null;

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100 flex flex-col">
      <header className="sticky top-0 z-10 bg-zinc-950/95 backdrop-blur border-b border-zinc-800">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={handleBack}
              className="px-2.5 py-1.5 text-xs font-medium text-zinc-300 hover:text-zinc-100 bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 rounded transition-colors"
            >
              ← Voltar
            </button>

            <div className="h-4 w-px bg-zinc-800" />

            <div className="flex items-center gap-2.5">
              <div className="w-2 h-5 bg-brand-primary rounded-xs" />
              <span className="font-semibold tracking-tight text-base text-zinc-100">
                Ficha de Atendimento
              </span>
              {fromAdmin && (
                <span className="px-2 py-0.5 text-[11px] font-mono uppercase tracking-wider bg-zinc-900 text-zinc-300 border border-zinc-700 rounded">
                  Admin
                </span>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            {fromAdmin && care && (
              <button
                type="button"
                onClick={handleGeneratePdf}
                disabled={isGeneratingPdf}
                className="px-3 py-1.5 text-xs font-medium bg-brand-primary hover:bg-brand-hover text-white rounded transition-colors disabled:opacity-50"
              >
                {isGeneratingPdf ? "Gerando PDF..." : "Gerar PDF"}
              </button>
            )}

            {care?.isPendingSync && !fromAdmin && (
              <span className="px-2.5 py-1 rounded text-xs font-mono bg-amber-950/60 text-amber-300 border border-amber-800/70">
                Pendente Sync
              </span>
            )}

            <div
              className={`px-2.5 py-1 rounded text-xs font-mono flex items-center gap-2 border ${
                fromAdmin || isOnline
                  ? "bg-zinc-900 text-zinc-300 border-zinc-800"
                  : "bg-amber-950/60 text-amber-300 border-amber-800/70"
              }`}
            >
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  fromAdmin || isOnline ? "bg-emerald-500" : "bg-amber-400"
                }`}
              />
              {fromAdmin ? "Online Direto" : isOnline ? "Online" : "Offline"}
            </div>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 py-6 flex flex-col gap-6">
        {error && (
          <div className="px-4 py-3 bg-red-950/60 border border-red-800/70 rounded-md text-red-300 text-xs">
            {error}
          </div>
        )}

        {fromAdmin && care && (
          <section className="border border-zinc-800 rounded-lg bg-zinc-900/40 p-4 flex flex-col gap-3">
            <form
              onSubmit={handleSendEmail}
              className="flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            >
              <div className="text-xs">
                <span className="font-medium text-zinc-200 block">
                  Enviar Relatório por E-mail
                </span>
                <span className="text-zinc-500">
                  Dispara o PDF deste atendimento para o destinatário informado.
                </span>
              </div>

              <div className="flex items-center gap-2 sm:w-96">
                <input
                  type="email"
                  required
                  value={recipientEmail}
                  onChange={(e) => setRecipientEmail(e.target.value)}
                  placeholder="destinatario@exemplo.com"
                  disabled={isSendingEmail}
                  className="flex-1 px-3 py-1.5 text-xs bg-zinc-950 border border-zinc-800 rounded text-zinc-100 placeholder:text-zinc-600 focus:outline-none focus:border-zinc-600 disabled:opacity-50"
                />
                <button
                  type="submit"
                  disabled={isSendingEmail || !recipientEmail.trim()}
                  className="px-3 py-1.5 text-xs font-medium bg-zinc-800 hover:bg-zinc-700 text-zinc-100 border border-zinc-700 rounded transition-colors disabled:opacity-50 shrink-0"
                >
                  {isSendingEmail ? "Enviando..." : "Enviar E-mail"}
                </button>
              </div>
            </form>

            {emailFeedback && (
              <div
                className={`px-3 py-2 rounded text-xs border ${
                  emailFeedback.type === "success"
                    ? "bg-emerald-950/60 border-emerald-800/70 text-emerald-300"
                    : "bg-red-950/60 border-red-800/70 text-red-300"
                }`}
              >
                {emailFeedback.text}
              </div>
            )}
          </section>
        )}

        {isLoading ? (
          <div className="py-16 text-center text-xs font-mono text-zinc-500">
            Carregando registro clínico...
          </div>
        ) : care ? (
          <>
            <section className="relative border border-zinc-800 rounded-lg bg-zinc-900/30 overflow-hidden p-5">
              {mts && (
                <span className={`absolute left-0 top-0 bottom-0 w-1 ${mts.bar}`} />
              )}

              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pl-1.5">
                <div>
                  <div className="flex items-center gap-2.5 text-xs font-mono text-zinc-500">
                    <span>REGISTRO #{care.id}</span>
                    {care.createdAt && (
                      <>
                        <span>•</span>
                        <span>
                          {new Date(care.createdAt).toLocaleString("pt-BR")}
                        </span>
                      </>
                    )}
                  </div>

                  <h1 className="text-xl font-semibold tracking-tight text-zinc-100 mt-1">
                    {care.personName || "Paciente Não Identificado"}
                  </h1>

                  <p className="text-xs text-zinc-400 mt-1">
                    Local da ocorrência:{" "}
                    <span className="text-zinc-200">{care.location || "--"}</span>
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {mts && (
                    <span
                      className={`inline-flex items-center px-2.5 py-1 text-xs font-medium rounded border ${mts.tag}`}
                    >
                      MTS: {mts.label}
                    </span>
                  )}

                  {start && (
                    <span
                      className={`inline-flex items-center px-2.5 py-1 text-xs font-medium rounded border ${start.tag}`}
                    >
                      START: {start.label}
                    </span>
                  )}
                </div>
              </div>
            </section>

            <section className="border border-zinc-800 rounded-lg bg-zinc-900/30 overflow-hidden">
              <div className="px-4 py-3 border-b border-zinc-800 bg-zinc-900/60">
                <h2 className="text-sm font-medium text-zinc-200">
                  Sinais Vitais Aferidos
                </h2>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 divide-y sm:divide-y-0 sm:divide-x divide-zinc-800">
                <div className="p-4">
                  <span className="text-[11px] font-mono uppercase text-zinc-500 block">
                    PA (mmHg)
                  </span>
                  <span className="text-lg font-semibold font-mono tabular-nums text-zinc-100 mt-1 block">
                    {care.bloodPressure || "--"}
                  </span>
                </div>

                <div className="p-4">
                  <span className="text-[11px] font-mono uppercase text-zinc-500 block">
                    FC (bpm)
                  </span>
                  <span className="text-lg font-semibold font-mono tabular-nums text-zinc-100 mt-1 block">
                    {care.heartRate ?? "--"}
                  </span>
                </div>

                <div className="p-4">
                  <span className="text-[11px] font-mono uppercase text-zinc-500 block">
                    FR (irpm)
                  </span>
                  <span className="text-lg font-semibold font-mono tabular-nums text-zinc-100 mt-1 block">
                    {care.respiratoryRate ?? "--"}
                  </span>
                </div>

                <div className="p-4">
                  <span className="text-[11px] font-mono uppercase text-zinc-500 block">
                    SpO₂ (%)
                  </span>
                  <span className="text-lg font-semibold font-mono tabular-nums text-zinc-100 mt-1 block">
                    {care.o2Sat !== null && care.o2Sat !== undefined
                      ? `${care.o2Sat}%`
                      : "--"}
                  </span>
                </div>

                <div className="p-4">
                  <span className="text-[11px] font-mono uppercase text-zinc-500 block">
                    Temp (ºC)
                  </span>
                  <span className="text-lg font-semibold font-mono tabular-nums text-zinc-100 mt-1 block">
                    {care.temperature !== null && care.temperature !== undefined
                      ? `${care.temperature}º`
                      : "--"}
                  </span>
                </div>

                <div className="p-4">
                  <span className="text-[11px] font-mono uppercase text-zinc-500 block">
                    Glasgow
                  </span>
                  <span className="text-lg font-semibold font-mono tabular-nums text-zinc-100 mt-1 block">
                    {care.glasgowScale ? `${care.glasgowScale} / 15` : "--"}
                  </span>
                </div>
              </div>
            </section>

            <section className="border border-zinc-800 rounded-lg bg-zinc-900/30 overflow-hidden">
              <div className="px-4 py-3 border-b border-zinc-800 bg-zinc-900/60">
                <h2 className="text-sm font-medium text-zinc-200">
                  Descrição Clínica & Conduta
                </h2>
              </div>

              <div className="p-4 sm:p-5">
                {care.description ? (
                  <p className="text-sm text-zinc-200 whitespace-pre-line leading-relaxed">
                    {care.description}
                  </p>
                ) : (
                  <p className="text-xs font-mono text-zinc-500">
                    Nenhuma descrição clínica registrada.
                  </p>
                )}
              </div>
            </section>

            <section className="border border-zinc-800 rounded-lg bg-zinc-900/30 overflow-hidden">
              <div className="px-4 py-3 border-b border-zinc-800 bg-zinc-900/60 flex items-center justify-between">
                <h2 className="text-sm font-medium text-zinc-200">
                  Medicações Administradas
                </h2>
                <span className="text-xs font-mono text-zinc-500">
                  {care.medicines?.length || 0}{" "}
                  {care.medicines?.length === 1 ? "item" : "itens"}
                </span>
              </div>

              {!care.medicines || care.medicines.length === 0 ? (
                <div className="p-4 sm:p-5">
                  <p className="text-xs font-mono text-zinc-500">
                    Nenhuma medicação administrada neste atendimento.
                  </p>
                </div>
              ) : (
                <div className="divide-y divide-zinc-800/80">
                  {care.medicines.map((med, idx) => (
                    <div
                      key={`${med.medicineId}-${idx}`}
                      className="px-4 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                    >
                      <div>
                        <p className="text-sm font-medium text-zinc-100">
                          {med.medicineName}
                        </p>
                        {med.notes && (
                          <p className="text-xs text-zinc-400 mt-0.5">
                            {med.notes}
                          </p>
                        )}
                      </div>

                      <div className="flex items-center gap-2 text-xs font-mono">
                        {med.batchNumber && (
                          <span className="px-2 py-0.5 rounded bg-zinc-900 text-zinc-400 border border-zinc-800">
                            Lote: {med.batchNumber}
                          </span>
                        )}
                        {med.dosage && (
                          <span className="px-2 py-0.5 rounded bg-zinc-900 text-zinc-200 border border-zinc-700">
                            {med.dosage}
                          </span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </>
        ) : null}
      </main>
    </div>
  );
}