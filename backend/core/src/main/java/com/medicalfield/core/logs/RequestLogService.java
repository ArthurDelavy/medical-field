package com.medicalfield.core.logs;

import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Service;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

@Service
@Slf4j 
@RequiredArgsConstructor 
public class RequestLogService {

    private final RequestLogRepository logRep;
    
    @Async
    public void saveLog(RequestLog data) {
        try {
            logRep.save(data);
        } catch (Exception e){
            log.error("Erro ao salvar log: {}", e.getMessage());
        }
    }
}
