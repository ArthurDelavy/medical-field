package com.medicalfield.core.care.dto;

import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;

public record AdministeredMedicineRequest(

    @Positive
    int medicineId,

    @NotBlank @Size(max = 100)
    @Schema(example = "1 ampola EV")
    String dosage,

    @Size(max = 500)
    @Schema(example = "Administrado lento")
    String notes
) {
    
}
