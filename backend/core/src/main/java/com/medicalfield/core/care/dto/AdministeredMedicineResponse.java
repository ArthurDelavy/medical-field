package com.medicalfield.core.care.dto;

import com.medicalfield.core.care.MedicalCareMedicine;

public record AdministeredMedicineResponse(
    int medicineId,
    String medicineName,
    String batchNumber,
    String dosage,
    String notes
) {
    public AdministeredMedicineResponse(MedicalCareMedicine item) {
        this(
            item.getMedicine().getId(),
            item.getMedicine().getName(),
            item.getMedicine().getBatchNumber(),
            item.getDosage(),
            item.getNotes()
        );
    }
}
