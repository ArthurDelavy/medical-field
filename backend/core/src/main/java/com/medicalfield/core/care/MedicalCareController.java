package com.medicalfield.core.care;

import java.util.List;
import java.util.Map;

import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.medicalfield.core.care.dto.MedicalCareResponse;
import com.medicalfield.core.care.dto.NewMedicalCareRequest;
import com.medicalfield.core.services.EmailService;
import com.medicalfield.core.services.PdfService;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.media.Content;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;

@RestController 
@RequiredArgsConstructor 
@RequestMapping("/atendimento")
@Tag(name = "Atendimento", description = "Controle dos atendimentos")
public class MedicalCareController {
    
    private final MedicalCareService mcrSvc;
    private final PdfService pdfSvc;
    private final EmailService emailSvc;


    @GetMapping
    @Operation(summary = "Lista todas os atendimentos")
        @SecurityRequirement(name = "BearerToken")
        @ApiResponse(responseCode = "200", description = "Listado com sucesso!")
        @ApiResponse(responseCode = "401", description = "Token ausente ou inválido", content = @Content)
    public ResponseEntity<List<MedicalCareResponse>> listAll() {
        List<MedicalCareResponse> responseData = mcrSvc.listAll()
                                                .stream()
                                                .map(MedicalCareResponse::new)
                                                .toList();

        return ResponseEntity.status(HttpStatus.OK).body(responseData);
    }

    @GetMapping("/pessoa/{personId}")
    @Operation(summary = "Lista todas os atendimentos de uma pessoa")
        @SecurityRequirement(name = "BearerToken")
        @ApiResponse(responseCode = "200", description = "Listado com sucesso!")
        @ApiResponse(responseCode = "401", description = "Token ausente ou inválido", content = @Content)
        @ApiResponse(responseCode = "404", description = "Pessoa não encontrada", content = @Content)
    public ResponseEntity<List<MedicalCareResponse>> listAllByPerson(@PathVariable int personId) {
        List<MedicalCareResponse> responseData = mcrSvc.listAllByPerson(personId)
                                                .stream()
                                                .map(MedicalCareResponse::new)
                                                .toList();

        return ResponseEntity.status(HttpStatus.OK).body(responseData);
    }


    @GetMapping("/{careId}")
    @Operation(summary = "Obtém um atendimento específico")
        @SecurityRequirement(name = "BearerToken")
        @ApiResponse(responseCode = "200", description = "Listado com sucesso!")
        @ApiResponse(responseCode = "401", description = "Token ausente ou inválido", content = @Content)
        @ApiResponse(responseCode = "404", description = "Atendimento não encontrado", content = @Content)
    public ResponseEntity<MedicalCareResponse> getById(@PathVariable int careId) {
        MedicalCareResponse responseData = new MedicalCareResponse(mcrSvc.getById(careId)); 
        return ResponseEntity.status(HttpStatus.OK).body(responseData);
    }


    @PostMapping
    @Operation(summary = "Inserir novo atendimento")
        @SecurityRequirement(name = "BearerToken")
        @ApiResponse(responseCode = "201", description = "Criado com sucesso!")
        @ApiResponse(responseCode = "400", description = "Um ou mais campos estão com valores inválidos", content = @Content)
        @ApiResponse(responseCode = "401", description = "Token ausente ou inválido", content = @Content)
    public ResponseEntity<MedicalCareResponse> newRecord(@RequestBody @Valid NewMedicalCareRequest data) {
        MedicalCareResponse responseData = new MedicalCareResponse(mcrSvc.newRecord(data));
        return ResponseEntity.status(HttpStatus.CREATED).body(responseData);
    }




    @GetMapping("/{careId}/pdf")
    @Operation(summary = "Obtém o PDF de um atendimento específico")
        @SecurityRequirement(name = "BearerToken")
        @ApiResponse(responseCode = "200", description = "Listado com sucesso!")
        @ApiResponse(responseCode = "401", description = "Token ausente ou inválido", content = @Content)
        @ApiResponse(responseCode = "404", description = "Atendimento não encontrado", content = @Content)
    public ResponseEntity<byte[]> getPdf(@PathVariable int careId) {
        byte[] pdfBytes = pdfSvc.generatePdf(careId);

        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_DISPOSITION, "inline; filename=atendimento-" + careId + ".pdf")
                .contentType(MediaType.APPLICATION_PDF)
                .body(pdfBytes);
    }


    @PostMapping("/{id}/email")
    @Operation(summary = "Envia o PDF de um atendimento específico por e-mail")
        @SecurityRequirement(name = "BearerToken")
        @ApiResponse(responseCode = "200", description = "Enviado com sucesso!")
        @ApiResponse(responseCode = "401", description = "Token ausente ou inválido", content = @Content)
        @ApiResponse(responseCode = "404", description = "Atendimento não encontrado", content = @Content)
    public ResponseEntity<Map<String, String>> sendEmail(@PathVariable int id, @RequestParam String email) {
        emailSvc.sendMedicalCareReport(id, email);
        return ResponseEntity.ok(Map.of("message", "Relatório enviado por e-mail com sucesso."));
    }
}
