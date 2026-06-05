package com.example.bank.dto;

import com.example.bank.model.AccountType;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.PositiveOrZero;
import java.math.BigDecimal;

public record AccountRequest(
        @NotNull Long customerId,
        @NotNull AccountType type,
        @PositiveOrZero BigDecimal openingBalance
) {
}
