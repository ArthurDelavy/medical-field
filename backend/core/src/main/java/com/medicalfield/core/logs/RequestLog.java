package com.medicalfield.core.logs;

import java.time.Instant;

import org.hibernate.annotations.DynamicInsert;
import org.hibernate.annotations.DynamicUpdate;

import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Entity
@Getter @Setter @Builder
@NoArgsConstructor @AllArgsConstructor
@DynamicInsert @DynamicUpdate 
@Table(name = "logs")
public class RequestLog {
    

    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    
    private String userIdentity;
    private String ipAddress;
    private String route;
    private String method;
    private Integer statusCode;
    private Instant timestamp;
    private long durationMs;



    /*

    IMPLEMENTAÇÃO MANUAL DO BUILDER


    public static Builder builder() {
        return new Builder();
    }

    public static class Builder {
        private Long id;
        private String userIdentity;
        private String ipAddress;
        private String route;
        private String method;
        private Integer statusCode;
        private Instant timestamp;
        private long durationMs;

        Builder() {
        }

        public Builder id(Long id) {
            this.id = id;
            return this;
        }

        public Builder userIdentity(String userIdentity) {
            this.userIdentity = userIdentity;
            return this;
        }

        public Builder ipAddress(String ipAddress) {
            this.ipAddress = ipAddress;
            return this;
        }

        public Builder route(String route) {
            this.route = route;
            return this;
        }

        public Builder method(String method) {
            this.method = method;
            return this;
        }

        public Builder statusCode(Integer statusCode) {
            this.statusCode = statusCode;
            return this;
        }

        public Builder timestamp(Instant timestamp) {
            this.timestamp = timestamp;
            return this;
        }

        public Builder durationMs(long durationMs) {
            this.durationMs = durationMs;
            return this;
        }

        public RequestLog build() {
            return new RequestLog(
                this.id,
                this.userIdentity,
                this.ipAddress,
                this.route,
                this.method,
                this.statusCode,
                this.timestamp,
                this.durationMs
            );
        }

        @Override
        public String toString() {
            return "RequestLog.Builder(id=" + this.id
                + ", userIdentity=" + this.userIdentity
                + ", ipAddress=" + this.ipAddress
                + ", route=" + this.route
                + ", method=" + this.method
                + ", statusCode=" + this.statusCode
                + ", timestamp=" + this.timestamp
                + ", durationMs=" + this.durationMs + ")";
        }
    }
     */

}
