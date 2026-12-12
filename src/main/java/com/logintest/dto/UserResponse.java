package com.logintest.dto;

import com.logintest.entity.Role;
import com.logintest.entity.User;

import java.time.LocalDateTime;

/**
 * Public representation of a user. Contains no password data.
 */
public record UserResponse(
        Long id,
        String firstName,
        String lastName,
        String userName,
        String email,
        boolean enabled,
        Role role,
        LocalDateTime createdAt,
        LocalDateTime updatedAt
) {

    public static UserResponse from(User user) {
        return new UserResponse(
                user.getId(),
                user.getFirstName(),
                user.getLastName(),
                user.getUserName(),
                user.getEmail(),
                user.isEnabled(),
                user.getRole(),
                user.getCreatedAt(),
                user.getUpdatedAt()
        );
    }
}
