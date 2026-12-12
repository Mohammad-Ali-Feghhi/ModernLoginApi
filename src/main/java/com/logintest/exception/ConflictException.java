package com.logintest.exception;

import org.springframework.http.HttpStatus;

/**
 * Raised when a unique field is already used. The optional field name lets the
 * frontend mark the matching input.
 */
public class ConflictException extends ApiException {

    private final String field;

    public ConflictException(String message, String field) {
        super(HttpStatus.CONFLICT, message);
        this.field = field;
    }

    public String getField() {
        return field;
    }
}
