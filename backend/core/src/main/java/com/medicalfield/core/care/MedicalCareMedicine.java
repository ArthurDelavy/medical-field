package com.medicalfield.core.care;

import com.medicalfield.core.medicine.Medicine;

import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.RequiredArgsConstructor;
import lombok.Setter;


@Entity 
@Getter @Setter @Builder 
@AllArgsConstructor @RequiredArgsConstructor 
@Table(name = "medical_care_medicines")
public class MedicalCareMedicine {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private int id;

    @ManyToOne(fetch = FetchType.LAZY) @JoinColumn(name = "medical_care_id")
    private MedicalCare medicalCare;

    @ManyToOne(fetch = FetchType.EAGER) @JoinColumn(name = "medicine_id")
    private Medicine medicine;

    private String dosage;

    private String notes;
}
