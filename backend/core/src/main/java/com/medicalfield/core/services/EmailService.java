package com.medicalfield.core.services;

import java.util.Base64;
import java.util.HashMap;
import java.util.Map;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;
import org.springframework.web.server.ResponseStatusException;

import com.medicalfield.core.care.MedicalCareService;
import com.medicalfield.core.person.PersonService;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class EmailService {

    private final MedicalCareService mdcSvc;
    private final PersonService psnSvc;
    private final PdfService pdfSvc;

    @Value("${services.email.url}")
    private String emailServiceUrl;

    public void sendMedicalCareReport(int careId, String email) {
        if (email == null || email.isBlank()) throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "O e-mail de destino é obrigatório.");

        var care = mdcSvc.getById(careId);
        String patientName = (care.getPerson() != null)
                ? psnSvc.getById(care.getPerson().getId()).getName()
                : "Paciente";

        byte[] pdfBytes = pdfSvc.generatePdf(careId);
        String pdfBase64 = Base64.getEncoder().encodeToString(pdfBytes);

        Map<String, Object> payload = new HashMap<>();
        payload.put("to", email.trim());
        payload.put("patientName", patientName);
        payload.put("careId", careId);
        payload.put("pdfBase64", pdfBase64);
        payload.put("filename", "atendimento-" + careId + ".pdf");

        RestClient.create(emailServiceUrl)
                .post()
                .uri("/email/send")
                .contentType(MediaType.APPLICATION_JSON)
                .body(payload)
                .retrieve()
                .toBodilessEntity();
    }
}
