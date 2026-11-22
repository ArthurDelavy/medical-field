package com.medicalfield.core.care;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import com.medicalfield.core.person.Person;

@Repository 
public interface MedicalCareRepository extends JpaRepository<MedicalCare, Integer>{
    
    @EntityGraph(attributePaths = {"person", "professional"})
    Optional<MedicalCare> findById(int id);

    @EntityGraph(attributePaths = {"person", "professional"})
    List<MedicalCare> findAll();

    @EntityGraph(attributePaths = {"person", "professional"})
    List<MedicalCare> findAllByPerson(Person person);

    @EntityGraph(attributePaths = {"person", "professional"})
    Optional<MedicalCare> findBySyncId(UUID syncId);
}
