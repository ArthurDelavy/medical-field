import { useState } from "react";
import { sendAtendimentoEmail } from "../services/adminService";

export function SendCareEmail({ careId }) {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [feedback, setFeedback] = useState(null);

  async function handleSendEmail(e) {
    e.preventDefault();
    if (!email.trim()) return;

    setLoading(true);
    setFeedback(null);

    try {
      await sendAtendimentoEmail(careId, email);
      setFeedback({ type: "success", text: "Relatório enviado por e-mail com sucesso!" });
      setEmail("");
    } catch (err) {
      setFeedback({
        type: "error",
        text: err?.message || "Erro ao enviar e-mail. Tente novamente.",
      });
    } finally {
      setLoading(false);
    }
  }

  return (
    <div style={{ marginTop: "16px" }}>
      <form onSubmit={handleSendEmail} style={{ display: "flex", gap: "8px", alignItems: "center" }}>
        <input
          type="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="Digite o e-mail do destinatário"
          disabled={loading}
          style={{
            padding: "8px 12px",
            borderRadius: "6px",
            border: "1px solid #ccc",
            flex: 1,
          }}
        />
        <button
          type="submit"
          disabled={loading || !email.trim()}
          style={{
            padding: "8px 16px",
            borderRadius: "6px",
            border: "none",
            backgroundColor: "#b91c1c",
            color: "#fff",
            fontWeight: "bold",
            cursor: loading || !email.trim() ? "not-allowed" : "pointer",
            opacity: loading || !email.trim() ? 0.6 : 1,
          }}
        >
          {loading ? "Enviando..." : "Enviar E-mail"}
        </button>
      </form>

      {feedback && (
        <p
          style={{
            marginTop: "8px",
            fontSize: "0.875rem",
            color: feedback.type === "success" ? "#15803d" : "#b91c1c",
          }}
        >
          {feedback.text}
        </p>
      )}
    </div>
  );
}