package com.example.bank.dto;

import com.example.bank.model.AccountType;
import java.math.BigDecimal;
import java.time.Instant;

public record AccountResponse(
        Long id,
        String accountNumber,
        AccountType type,
        BigDecimal balance,
        Long customerId,
        String customerName,
        Instant createdAt
) {
}
