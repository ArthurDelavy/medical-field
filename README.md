# MedicalField - Prontuário Médico de Emergência (APH)

> **Disciplina:** Arquitetura de Software - Univates (2026/B)  
> **Professor:** Fabrício Pretto  

---

## 🎯 O que é o Projeto

O **MedicalField** é um sistema **Offline-First** voltado para equipes de Atendimento Pré-Hospitalar (**APH**, como SAMU e Corpo de Bombeiros) que atuam em locais sem acesso garantido à internet.

* **Módulo Socorrista:** Permite registrar sinais vitais, Escala de Glasgow, triagem (Manchester/START) e medicamentos administrados diretamente no banco local do dispositivo. Quando a conexão retorna, os registros pendentes são sincronizados automaticamente com o servidor.
* **Painel Administrativo:** Permite consultar ocorrências em tempo real, gerar fichas clínicas padronizadas em **PDF** e enviá-las por **e-mail** diretamente para o destinatário informado.

---

## 🛠️ Tecnologias Utilizadas

* **Frontend:** React, Vite, Tailwind CSS e Dexie.js (IndexedDB para persistência offline).
* **Backend Core (Porta `8080`):** Java 17+ e Spring Boot - domínio principal, autenticação JWT, persistência e orquestração entre serviços.
* **Gerador de PDF (Porta `8001`):** Python 3.10+, FastAPI e `fpdf2` - renderização do relatório clínico em PDF.
* **Disparador de E-mails (Porta `3001`):** Node.js, Express e Nodemailer - envio de e-mails com o PDF anexado via SMTP.
* **Banco de Dados:** PostgreSQL.

---

## 📌 Design Patterns Aplicados

* **Singleton *(Criacional)*:** Garante uma única instância compartilhada do pool de conexões SMTP no microsserviço Node.js (`SmtpTransporterSingleton`) e nos beans gerenciados pelo Spring Boot.
* **Builder *(Criacional)*:** Utilizado na construção fluente e imutável dos registros de log e objetos de domínio no Java.
- **Template Method *(Comportamental)*:** Define o esqueleto fixo do fluxo de geração de documentos no serviço em Python (`BasePdfGenerator`), delegando às subclasses (como `AtendimentoPdfGenerator`) apenas o preenchimento das seções e regras específicas de cada tipo de relatório.
* **Composite *(Estrutural)*:** Estrutura o documento PDF em uma árvore hierárquica de seções (`PdfSection`), permitindo renderizar blocos simples e compostos de forma uniforme.
* **Strategy *(Comportamental)*:** Permite alternar entre diferentes estratégias de envio de e-mail no Node.js (`SmtpMailStrategy` para envio real via SMTP e `ConsoleMailStrategy` para simulação em desenvolvimento).
* **Chain of Responsibility *(Comportamental)*:** Encadeamento sequencial de filtros HTTP no Spring Security (`SecurityFilter` -> `RequestLoggingFilter`).

---

## 🚀 Como Rodar Localmente

### Pré-requisitos
* Java JDK 17+ e Maven
* Python 3.10+
* Node.js 18+
* PostgreSQL rodando localmente

### 1. Backend Core (`Java / Spring Boot`)
Configure as credenciais do PostgreSQL e as URLs dos serviços (`services.pdf.url=http://localhost:8001` e `services.email.url=http://localhost:3001`) no `application.properties`:
```bash
cd backend/core
./gradlew bootRun
```

### 2. Gerador de PDF (`Python / FastAPI`)
```bash
cd backend/pdf-generator
python -m venv venv
.\venv\Scripts\activate   # Linux/macOS: source venv/bin/activate
pip install -r requirements.txt
uvicorn main:app --reload --port 8001
```

### 3. Disparador de E-mails (`Node.js / Express`)
Crie o arquivo `.env` na pasta com `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS` e `MAIL_FROM`:
```bash
cd backend/mail-sender
npm install
node index.js
```

### 4. Frontend (`React / Vite`)
Configure `VITE_API_URL=http://localhost:8080` no `frontend/.env`:
```bash
cd frontend
npm install
npm run dev
