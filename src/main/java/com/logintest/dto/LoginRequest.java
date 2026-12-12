package com.logintest.dto;

import jakarta.validation.constraints.NotBlank;

/**
 * Request body for password authentication.
 */
public record LoginRequest(

        @NotBlank(message = "نام کاربری الزامی است.")
        String userName,

        @NotBlank(message = "گذرواژه الزامی است.")
        String password,

        boolean rememberMe
) {
}
