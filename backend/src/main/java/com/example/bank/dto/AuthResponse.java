package com.example.bank.dto;

public record AuthResponse(
        String role,
        Long customerId,
        String displayName
) {
}
