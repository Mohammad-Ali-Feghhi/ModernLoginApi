package com.logintest.dto;

/**
 * Aggregated counters shown on the dashboard.
 */
public record UserStatsResponse(
        long totalUsers,
        long activeUsers,
        long inactiveUsers,
        long adminUsers,
        long regularUsers,
        long createdInLastWeek
) {
}
