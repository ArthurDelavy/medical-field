from abc import ABC, abstractmethod
from datetime import datetime
from fpdf import FPDF


def safe_text(value) -> str:
    if value is None:
        return ""
    return str(value).encode("latin-1", errors="replace").decode("latin-1")


def write_field(pdf: FPDF, label: str, value: str):
    pdf.set_x(pdf.l_margin)
    pdf.set_font("Helvetica", "B", 9)
    pdf.cell(35, 6, label)
    pdf.set_font("Helvetica", "", 9)
    remaining_width = pdf.w - pdf.r_margin - pdf.get_x()
    pdf.multi_cell(remaining_width, 6, str(value))






class AtendimentoNormalizerTemplate(ABC):
    def normalize(self, raw: dict) -> dict:
        cabecalho = self._extrair_cabecalho(raw)
        return {
            "id": cabecalho["id"],
            "dataHora": cabecalho["dataHora"],
            "paciente": self._extrair_paciente(raw),
            "atendimento": self._extrair_atendimento(raw),
            "medicacoes": self._extrair_medicacoes(raw),
        }

    @abstractmethod
    def _extrair_cabecalho(self, raw: dict) -> dict:
        pass

    @abstractmethod
    def _extrair_paciente(self, raw: dict) -> dict:
        pass

    @abstractmethod
    def _extrair_atendimento(self, raw: dict) -> dict:
        pass

    @abstractmethod
    def _extrair_medicacoes(self, raw: dict) -> list:
        pass



class ApiAtendimentoNormalizer(AtendimentoNormalizerTemplate):
    BLOOD_MAP = {
        "A_POSITIVE": "A+", "A_NEGATIVE": "A-",
        "B_POSITIVE": "B+", "B_NEGATIVE": "B-",
        "AB_POSITIVE": "AB+", "AB_NEGATIVE": "AB-",
        "O_POSITIVE": "O+", "O_NEGATIVE": "O-",
    }

    MTS_MAP = {
        "RED": "Vermelho (Emergencia)",
        "ORANGE": "Laranja (Muito Urgente)",
        "YELLOW": "Amarelo (Urgente)",
        "GREEN": "Verde (Pouco Urgente)",
        "BLUE": "Azul (Nao Urgente)",
        "BLACK": "Preto (Obito / Expectante)",
    }

    def _extrair_cabecalho(self, raw: dict) -> dict:
        atend = raw.get("atendimento") or raw
        created_raw = atend.get("createdAt")

        if isinstance(created_raw, str):
            try:
                formatted_date = datetime.fromisoformat(
                    created_raw.replace("Z", "+00:00")
                ).strftime("%d/%m/%Y %H:%M")
            except Exception:
                formatted_date = created_raw
        elif isinstance(created_raw, list) and len(created_raw) >= 5:
            formatted_date = (
                f"{created_raw[2]:02d}/{created_raw[1]:02d}/{created_raw[0]} "
                f"{created_raw[3]:02d}:{created_raw[4]:02d}"
            )
        else:
            formatted_date = datetime.now().strftime("%d/%m/%Y %H:%M")

        return {
            "id": safe_text(atend.get("id", "--")),
            "dataHora": safe_text(formatted_date),
        }

    def _extrair_paciente(self, raw: dict) -> dict:
        atend = raw.get("atendimento") or raw
        pessoa = raw.get("pessoa") or {}
        pront = raw.get("prontuario") or {}

        return {
            "nome": safe_text(pessoa.get("name") or atend.get("personName") or "Paciente Nao Identificado"),
            "documento": safe_text(pessoa.get("document") or "Nao informado"),
            "genero": safe_text(pessoa.get("gender") or "--"),
            "tipoSanguineo": safe_text(self.BLOOD_MAP.get(pront.get("bloodType"), "Nao informado")),
            "alergias": safe_text(pront.get("allergies") or "Nenhuma relatada"),
            "comorbidades": safe_text(pront.get("comorbidities") or "Nenhuma relatada"),
        }

    def _extrair_atendimento(self, raw: dict) -> dict:
        atend = raw.get("atendimento") or raw

        return {
            "local": safe_text(atend.get("location") or "--"),
            "mts": safe_text(self.MTS_MAP.get(atend.get("mtsClassification"), atend.get("mtsClassification") or "--")),
            "start": safe_text(self.MTS_MAP.get(atend.get("startClassification"), atend.get("startClassification") or "--")),
            "pa": safe_text(atend.get("bloodPressure") or "--"),
            "fc": f"{atend['heartRate']} bpm" if atend.get("heartRate") is not None else "--",
            "fr": f"{atend['respiratoryRate']} irpm" if atend.get("respiratoryRate") is not None else "--",
            "spo2": f"{atend['o2Sat']}%" if atend.get("o2Sat") is not None else "--",
            "temp": f"{atend['temperature']} C" if atend.get("temperature") is not None else "--",
            "glasgow": f"{atend['glasgowScale']}/15" if atend.get("glasgowScale") is not None else "--",
            "descricao": safe_text(atend.get("description") or "Sem descricao clinica registrada."),
        }

    def _extrair_medicacoes(self, raw: dict) -> list:
        atend = raw.get("atendimento") or raw
        meds_raw = (
            atend.get("medicines")
            or atend.get("administeredMedicines")
            or []
        )

        return [
            {
                "nome": safe_text(m.get("medicineName") or (m.get("medicine") or {}).get("name") or f"Medicamento #{m.get('medicineId', '')}"),
                "dosagem": safe_text(m.get("dosage") or "Dose nao informada"),
                "lote": safe_text(m.get("batchNumber") or (m.get("medicine") or {}).get("batchNumber") or "--"),
            }
            for m in meds_raw
        ]






class PdfSection(ABC):
    @abstractmethod
    def render(self, pdf: FPDF, data: dict):
        pass


class PdfSectionGroup(PdfSection):
    def __init__(self, sections: list[PdfSection] = None):
        self._sections: list[PdfSection] = sections or []

    def add(self, section: PdfSection):
        self._sections.append(section)

    def remove(self, section: PdfSection):
        self._sections.remove(section)

    def render(self, pdf: FPDF, data: dict):
        for section in self._sections:
            section.render(pdf, data)



class BlocoPaciente(PdfSection):
    def render(self, pdf: FPDF, data: dict):
        p = data["paciente"]
        pdf.set_x(pdf.l_margin)
        pdf.set_font("Helvetica", "B", 11)
        pdf.set_fill_color(240, 240, 240)
        pdf.cell(0, 8, " 1. IDENTIFICACAO E HISTORICO DO PACIENTE", ln=True, fill=True)
        pdf.ln(2)

        write_field(pdf, "Nome:", p["nome"])
        write_field(
            pdf,
            "Documento:",
            f"{p['documento']}   |   Genero: {p['genero']}   |   Tipo Sanguineo: {p['tipoSanguineo']}",
        )
        write_field(pdf, "Alergias:", p["alergias"])
        write_field(pdf, "Comorbidades:", p["comorbidades"])
        pdf.ln(4)


class BlocoAtendimento(PdfSection):
    def render(self, pdf: FPDF, data: dict):
        a = data["atendimento"]
        pdf.set_x(pdf.l_margin)
        pdf.set_font("Helvetica", "B", 11)
        pdf.set_fill_color(240, 240, 240)
        pdf.cell(0, 8, " 2. DADOS DA OCORRENCIA E SINAIS VITAIS", ln=True, fill=True)
        pdf.ln(2)

        write_field(pdf, "Local:", a["local"])
        write_field(pdf, "Classificacao:", f"MTS: {a['mts']}   |   START: {a['start']}")
        write_field(
            pdf,
            "Sinais Vitais:",
            f"PA: {a['pa']}  |  FC: {a['fc']}  |  FR: {a['fr']}  |  SpO2: {a['spo2']}  |  Temp: {a['temp']}  |  Glasgow: {a['glasgow']}",
        )
        pdf.ln(2)

        pdf.set_x(pdf.l_margin)
        pdf.set_font("Helvetica", "B", 9)
        pdf.cell(0, 6, "Descricao Clinica / Conduta:", ln=True)
        pdf.set_font("Helvetica", "", 9)
        pdf.multi_cell(pdf.epw, 6, a["descricao"])
        pdf.ln(4)


class BlocoMedicacoes(PdfSection):
    def render(self, pdf: FPDF, data: dict):
        meds = data["medicacoes"]
        pdf.set_x(pdf.l_margin)
        pdf.set_font("Helvetica", "B", 11)
        pdf.set_fill_color(240, 240, 240)
        pdf.cell(0, 8, " 3. MEDICACOES ADMINISTRADAS", ln=True, fill=True)
        pdf.ln(2)

        pdf.set_font("Helvetica", "", 9)
        if not meds:
            pdf.set_x(pdf.l_margin)
            pdf.cell(0, 6, "Nenhuma medicacao administrada neste atendimento.", ln=True)
        else:
            for med in meds:
                pdf.set_x(pdf.l_margin)
                pdf.multi_cell(
                    pdf.epw,
                    6,
                    f"- {med['nome']} | Dose: {med['dosagem']} | Lote: {med['lote']}",
                )
        pdf.ln(4)





class UnifiedAtendimentoPdf:
    def __init__(self):
        self.normalizer = ApiAtendimentoNormalizer()
        self.root_section = PdfSectionGroup([
            BlocoPaciente(),
            BlocoAtendimento(),
            BlocoMedicacoes(),
        ])

    def build(self, raw_payload: dict) -> bytes:
        adapted_data = self.normalizer.normalize(raw_payload)

        pdf = FPDF()
        pdf.add_page()

        pdf.set_font("Helvetica", "B", 15)
        pdf.cell(0, 8, f"RELATORIO DE ATENDIMENTO APH #{adapted_data['id']}", ln=True)
        pdf.set_font("Helvetica", "", 9)
        pdf.set_text_color(100, 100, 100)
        pdf.cell(0, 6, f"MedicalField Central  |  Data/Hora: {adapted_data['dataHora']}", ln=True)
        pdf.set_text_color(0, 0, 0)
        pdf.ln(4)

        self.root_section.render(pdf, adapted_data)

        return bytes(pdf.output())