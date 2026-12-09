package com.medicalfield.core.services;

import java.util.HashMap;
import java.util.Map;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;

import com.medicalfield.core.care.MedicalCareService;
import com.medicalfield.core.care.dto.MedicalCareResponse;
import com.medicalfield.core.person.PersonService;
import com.medicalfield.core.person.dto.PersonResponse;
import com.medicalfield.core.records.MedicalRecordService;
import com.medicalfield.core.records.dto.MedicalRecordResponse;

import lombok.RequiredArgsConstructor;

@Service 
@RequiredArgsConstructor 
public class PdfService {

    private final PersonService psnSvc;
    private final MedicalRecordService mrcSvc;
    private final MedicalCareService mdcSvc;

    @Value("${services.pdf.url}")
    private String pdfServiceUrl;


    public byte[] generatePdf(int careId) {

        MedicalCareResponse medCareData = new MedicalCareResponse(mdcSvc.getById(careId));
        PersonResponse personData = new PersonResponse(psnSvc.getById(medCareData.personId()));
        
        MedicalRecordResponse medRecordData = null;
        try {
            medRecordData = new MedicalRecordResponse(mrcSvc.getByPerson(medCareData.personId()));
        } catch (Exception e) {}


        Map<String, Object> payload = new HashMap<>();
        payload.put("atendimento", medCareData);
        payload.put("pessoa", personData);
        payload.put("prontuario", medRecordData);


        return RestClient.create(pdfServiceUrl)
            .post()
            .uri("/pdf/atendimento")
            .contentType(MediaType.APPLICATION_JSON)
            .body(payload)
            .retrieve()
            .body(byte[].class);
    }

}
