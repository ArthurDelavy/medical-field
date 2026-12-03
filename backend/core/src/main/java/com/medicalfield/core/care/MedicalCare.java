package com.medicalfield.core.care;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

import org.hibernate.annotations.DynamicInsert;
import org.hibernate.annotations.DynamicUpdate;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

import com.medicalfield.core.care.enums.ManchesterClassification;
import com.medicalfield.core.care.enums.StartClassification;
import com.medicalfield.core.person.Person;
import com.medicalfield.core.user.User;

import jakarta.persistence.CascadeType;
import jakarta.persistence.Entity;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.OneToMany;
import jakarta.persistence.Table;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Entity
@Getter @Setter @Builder
@AllArgsConstructor @NoArgsConstructor
@DynamicInsert @DynamicUpdate 
@Table(name = "medical_cares")
public class MedicalCare {
    
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private int id;

    @ManyToOne @JoinColumn(name = "person_id")
    private Person person;

    @ManyToOne @JoinColumn(name = "professional_id")
    private User professional;


    private String location;


    private String bloodPressure;
    private Integer heartRate;
    private Integer respiratoryRate;
    private Integer o2Sat;
    private BigDecimal temperature;
    private Integer glasgowScale;

    @Enumerated @JdbcTypeCode(SqlTypes.NAMED_ENUM)
    private ManchesterClassification mtsClassification;

    @Enumerated @JdbcTypeCode(SqlTypes.NAMED_ENUM)
    private StartClassification startClassification;
    private String description;

    @OneToMany(mappedBy = "medicalCare", cascade = CascadeType.ALL, orphanRemoval = true)
    @Builder.Default
    private List<MedicalCareMedicine> administeredMedicines = new ArrayList<>();

    private Instant createdAt;
    private UUID syncId;
}
