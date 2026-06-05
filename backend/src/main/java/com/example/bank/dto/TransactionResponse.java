package com.example.bank.dto;

import com.example.bank.model.TransactionType;
import java.math.BigDecimal;
import java.time.Instant;

public record TransactionResponse(
        Long id,
        Long accountId,
        TransactionType type,
        BigDecimal amount,
        BigDecimal resultingBalance,
        String description,
        Instant createdAt
) {
}
