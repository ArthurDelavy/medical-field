from fastapi import FastAPI
from fastapi.responses import Response
from typing import Any
from generators import UnifiedAtendimentoPdf

app = FastAPI(title="MedicalField PDF Service")
pdf_builder = UnifiedAtendimentoPdf()


@app.post("/pdf/atendimento")
def generate_atendimento_pdf(payload: dict[str, Any]):
    pdf_bytes = pdf_builder.build(payload)
    care_id = payload.get("id", "relatorio")
    return Response(
        content=pdf_bytes,
        media_type="application/pdf",
        headers={"Content-Disposition": f"inline; filename=atendimento-{care_id}.pdf"},
    )