package com.medicalfield.core.care;

import java.util.List;

import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.validation.annotation.Validated;

import com.medicalfield.core.care.dto.AdministeredMedicineRequest;
import com.medicalfield.core.care.dto.NewMedicalCareRequest;
import com.medicalfield.core.exceptions.custom.ElementNotFoundException;
import com.medicalfield.core.medicine.Medicine;
import com.medicalfield.core.medicine.MedicineService;
import com.medicalfield.core.person.Person;
import com.medicalfield.core.person.PersonService;
import com.medicalfield.core.user.User;
import com.medicalfield.core.user.UserService;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;

@Service 
@Validated 
@RequiredArgsConstructor 
@Transactional(readOnly = true)
public class MedicalCareService {
    
    private final MedicalCareRepository mcrRep;

    private final PersonService psnSvc;
    private final UserService usrSvc;
    private final MedicineService mdcSvc;


    public List<MedicalCare> listAll() {
        return mcrRep.findAll();
    }

    public List<MedicalCare> listAllByPerson(int personId) {
        Person person = psnSvc.getById(personId);
        return mcrRep.findAllByPerson(person);
    }

    public MedicalCare getById(int id) {
        return mcrRep.findById(id).orElseThrow(() -> new ElementNotFoundException("Erro ao buscar atendimento."));
    }



    @Transactional
    public MedicalCare newRecord(@Valid NewMedicalCareRequest data) {

        MedicalCare savedRecord = mcrRep.findBySyncId(data.syncId()).orElse(null);
        if (savedRecord != null) return savedRecord;

        var authentication = SecurityContextHolder.getContext().getAuthentication();
        User professional = (User) usrSvc.findByEmail(authentication.getName());

        MedicalCare newCare = MedicalCare.builder()
            .person(psnSvc.getById(data.personId()))
            .professional(professional)
            .location(data.location())
            .bloodPressure(data.bloodPressure())
            .heartRate(data.heartRate())
            .respiratoryRate(data.respiratoryRate())
            .o2Sat(data.o2Sat())
            .temperature(data.temperature())
            .glasgowScale(data.glasgowScale())
            .mtsClassification(data.mtsClassification())
            .startClassification(data.startClassification())
            .description(data.description())
            .createdAt(data.createdAt())
            .syncId(data.syncId())
            .build();

        if (data.medicines() != null && !data.medicines().isEmpty()) {
            for (AdministeredMedicineRequest item : data.medicines()) {
                Medicine medicine = mdcSvc.getById(item.medicineId());

                MedicalCareMedicine careMedicine = MedicalCareMedicine.builder()
                    .medicalCare(newCare)
                    .medicine(medicine)
                    .dosage(item.dosage())
                    .notes(item.notes())
                    .build();

                newCare.getAdministeredMedicines().add(careMedicine);
            }
        }

        return mcrRep.save(newCare);
    }
}
