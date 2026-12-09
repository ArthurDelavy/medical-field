package com.medicalfield.core.logs;

import java.io.IOException;
import java.time.Instant;

import org.springframework.security.authentication.AnonymousAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import com.medicalfield.core.user.User;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import lombok.RequiredArgsConstructor;


@Component
@RequiredArgsConstructor 
public class RequestLoggingFilter extends OncePerRequestFilter {

    private final RequestLogService logService;

    @Override
    protected void doFilterInternal(
            HttpServletRequest request,
            HttpServletResponse response,
            FilterChain filterChain
    ) throws ServletException, IOException {

        long startTime = System.currentTimeMillis();

        try {
            filterChain.doFilter(request, response);
        } finally {
            long durationMs = System.currentTimeMillis() - startTime;
            String route = request.getRequestURI();

            if (!"GET".equalsIgnoreCase(request.getMethod()) && 
                !"OPTIONS".equalsIgnoreCase(request.getMethod()) &&
                !route.startsWith("/swagger-ui") &&
                !route.startsWith("/v3/api-docs"))
            {
                
                
                String fullRoute = request.getQueryString() != null
                    ? route + "?" + request.getQueryString()
                    : route;

                String userIdentity = "anonymous";
                Authentication auth = SecurityContextHolder.getContext().getAuthentication();
                if (auth != null && auth.isAuthenticated() && !(auth instanceof AnonymousAuthenticationToken)) {
                    if (auth.getPrincipal() instanceof User user) userIdentity = user.getIdentity();
                    else userIdentity = auth.getName();
                }

                RequestLog logEntry = RequestLog.builder()
                        .userIdentity(userIdentity)
                        .ipAddress(request.getRemoteAddr())
                        .route(fullRoute)
                        .method(request.getMethod())
                        .statusCode(response.getStatus())
                        .timestamp(Instant.now())   
                        .durationMs(durationMs)
                        .build();

                logService.saveLog(logEntry);
            }
        }
    }
}
