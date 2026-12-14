import nodemailer from "nodemailer";



class SmtpTransporterSingleton {
  static instance = null;

  static getInstance() {
    if (!SmtpTransporterSingleton.instance) {
      SmtpTransporterSingleton.instance = nodemailer.createTransport({
        host: process.env.SMTP_HOST,
        port: Number(process.env.SMTP_PORT || 587),
        secure: Number(process.env.SMTP_PORT) === 465,
        auth: {
          user: process.env.SMTP_USER,
          pass: process.env.SMTP_PASS,
        },
      });
    }
    return SmtpTransporterSingleton.instance;
  }
}






export class MailStrategy {
  async send(payload) {
    throw new Error("metodo send() n foi implementado");
  }
}



export class SmtpMailStrategy extends MailStrategy {
  async send({ to, subject, html, attachments }) {
    const transporter = SmtpTransporterSingleton.getInstance();
    const info = await transporter.sendMail({
      from: process.env.MAIL_FROM,
      to,
      subject,
      html,
      attachments,
    });
    return { messageId: info.messageId, provider: "smtp" };
  }
}


export class ConsoleMailStrategy extends MailStrategy {
  async send({ to, subject, attachments }) {
    console.log(`[MOCK EMAIL] Para: ${to} | Assunto: ${subject} | Anexos: ${attachments?.length || 0}`);
    return { messageId: `mock-${Date.now()}`, provider: "console" };
  }
}




export class MailContext {
  constructor(strategy) {
    this.setStrategy(strategy);
  }

  setStrategy(strategy) {
    this.strategy = strategy;
  }

  async sendMail(payload) {
    return this.strategy.send(payload);
  }
}