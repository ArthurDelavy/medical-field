package com.medicalfield.core.care.dto;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;
import java.util.UUID;

import com.medicalfield.core.care.enums.ManchesterClassification;
import com.medicalfield.core.care.enums.StartClassification;

import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.PositiveOrZero;
import jakarta.validation.constraints.Size;

public record NewMedicalCareRequest(

    @Positive
    @Schema(example = "1")
    int personId,

    @NotBlank @Size(max = 100)
    @Schema(example = "Em frente à rótula de acesso da cidade")
    String location,

    @Pattern(regexp = ".*\\S.*") @Size(max = 20)
    @Schema(example = "16/8")
    String bloodPressure,

    @PositiveOrZero 
    @Schema(example = "40", description = "(bpm)")
    Integer heartRate,

    @PositiveOrZero 
    @Schema(example = "5", description = "(irpm)")
    Integer respiratoryRate,

    @Min(0) @Max(100)
    @Schema(example = "60", description = "(%)")
    Integer o2Sat,

    @Positive
    @Schema(example = "38.5", description = "(ºC)")
    BigDecimal temperature,

    @Min(3) @Max(15)
    @Schema(example = "11")
    Integer glasgowScale,

    @Schema(example = "RED")
    ManchesterClassification mtsClassification,

    @Schema(example = "RED")
    StartClassification startClassification,

    @Pattern(regexp = ".*\\S.*") @Size(max = 5000)
    @Schema(example = "...")
    String description,

    @Valid
    List<AdministeredMedicineRequest> medicines,

    @NotNull
    Instant createdAt,

    @NotNull
    UUID syncId

) {
}
