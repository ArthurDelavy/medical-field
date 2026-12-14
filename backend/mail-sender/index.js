import "dotenv/config";
import express from "express";
import cors from "cors";
import {
  SmtpMailStrategy,
  ConsoleMailStrategy,
  MailContext,
} from "./strategies/mailStrategy.js";



const app = express();
app.use(cors());
app.use(express.json({ limit: "15mb" }));




const initialStrategy =
  process.env.MAIL_STRATEGY === "console"
    ? new ConsoleMailStrategy()
    : new SmtpMailStrategy();

const mailContext = new MailContext(initialStrategy);





app.post("/email/send", async (req, res) => {
  try {
    const { to, patientName, careId, pdfBase64, filename } = req.body;

    if (!to || !pdfBase64) {
      return res
        .status(400)
        .json({ message: "Campos 'to' e 'pdfBase64' são obrigatórios." });
    }

    const html = `
      <div style="font-family: Arial, sans-serif; color: #222; line-height: 1.5;">
        <h2 style="color: #b91c1c;">Notificação de Atendimento APH #${careId ?? ""}</h2>
        <p>Olá,</p>
        <p>Informamos que <strong>${patientName || "o paciente"}</strong> recebeu atendimento pré-hospitalar registrado no sistema <strong>MedicalField</strong>.</p>
        <p>Segue em anexo o relatório completo da ocorrência em formato PDF.</p>
        <hr style="border: none; border-top: 1px solid #ddd; margin: 20px 0;" />
        <small style="color: #666;">Mensagem automática enviada pela Central MedicalField.</small>
      </div>
    `;

    const result = await mailContext.sendMail({
      to,
      subject: `Relatório de Atendimento APH #${careId ?? ""} - ${patientName || "Paciente"}`,
      html,
      attachments: [
        {
          filename: filename || `atendimento-${careId || "relatorio"}.pdf`,
          content: Buffer.from(pdfBase64, "base64"),
          contentType: "application/pdf",
        },
      ],
    });

    return res.status(200).json({ status: "sent", ...result });
  } catch (error) {
    console.error("Erro ao enviar e-mail:", error);
    return res
      .status(500)
      .json({ message: "Falha no disparo de e-mail", error: error.message });
  }
});

const PORT = process.env.PORT || 3001;
app.listen(PORT, () => {
  console.log(`Email Dispatcher rodando na porta ${PORT}`);
});