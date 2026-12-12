package com.logintest.exception;

import org.springframework.http.HttpStatus;

/**
 * Base class for expected application errors. The HTTP status is carried so the
 * controller layer stays free of error mapping logic.
 */
public class ApiException extends RuntimeException {

    private final HttpStatus status;

    public ApiException(HttpStatus status, String message) {
        super(message);
        this.status = status;
    }

    public HttpStatus getStatus() {
        return status;
    }
}
