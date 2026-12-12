package com.logintest.dto;

import java.time.Instant;
import java.util.Map;

/**
 * Uniform error payload returned by the global exception handler.
 */
public record ApiErrorResponse(
        Instant timestamp,
        int status,
        String message,
        Map<String, String> fieldErrors,
        String path
) {
}
