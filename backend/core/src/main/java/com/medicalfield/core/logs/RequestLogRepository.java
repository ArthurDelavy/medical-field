package com.medicalfield.core.logs;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;


@Repository 
public interface RequestLogRepository extends JpaRepository<RequestLog, Long>{
    
}
