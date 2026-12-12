package com.logintest.dto;

import com.logintest.entity.Role;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

/**
 * Request body for updating a user. The password is optional; when it is blank
 * the current password is kept.
 */
public record UpdateUserRequest(

        @NotBlank(message = "نام الزامی است.")
        @Size(max = 100, message = "نام نباید بیشتر از ۱۰۰ نویسه باشد.")
        String firstName,

        @NotBlank(message = "نام خانوادگی الزامی است.")
        @Size(max = 100, message = "نام خانوادگی نباید بیشتر از ۱۰۰ نویسه باشد.")
        String lastName,

        @NotBlank(message = "نام کاربری الزامی است.")
        @Size(min = 3, max = 30, message = "نام کاربری باید بین ۳ تا ۳۰ نویسه باشد.")
        @Pattern(regexp = "^[A-Za-z0-9._]+$",
                message = "نام کاربری فقط می‌تواند شامل حروف انگلیسی، رقم، نقطه و زیرخط باشد.")
        String userName,

        @NotBlank(message = "ایمیل الزامی است.")
        @Email(message = "قالب ایمیل درست نیست.")
        @Size(max = 150, message = "ایمیل نباید بیشتر از ۱۵۰ نویسه باشد.")
        String email,

        // Blank means "keep the current password".
        @Pattern(regexp = "^$|^(?=.*[A-Za-z])(?=.*\\d).{8,72}$",
                message = "گذرواژه باید بین ۸ تا ۷۲ نویسه و شامل حرف و رقم باشد.")
        String password,

        @NotNull(message = "وضعیت حساب الزامی است.")
        Boolean enabled,

        Role role
) {
}
