package com.medicalfield.core.care.dto;

import java.math.BigDecimal;
import java.time.Instant;

import com.medicalfield.core.care.MedicalCare;
import com.medicalfield.core.care.enums.ManchesterClassification;
import com.medicalfield.core.care.enums.StartClassification;

public record MedicalCareResponse(
    
    int id,

    int personId,

    String personName,

    String professionalName,

    String location,

    String bloodPressure,

    Integer heartRate,

    Integer respiratoryRate,

    Integer o2Sat,

    BigDecimal temperature,

    Integer glasgowScale,

    ManchesterClassification mtsClassification,

    StartClassification startClassification,

    String description,

    Instant createdAt

) {

    public MedicalCareResponse(MedicalCare data) {
        this(
            data.getId(),
            data.getPerson().getId(),
            data.getPerson().getName(),
            data.getProfessional().getName(),
            data.getLocation(),
            data.getBloodPressure(),
            data.getHeartRate(),
            data.getRespiratoryRate(),
            data.getO2Sat(),
            data.getTemperature(),
            data.getGlasgowScale(),
            data.getMtsClassification(),
            data.getStartClassification(),
            data.getDescription(),
            data.getCreatedAt()
        );
    }
}
