package com.example.bank.controller;

import com.example.bank.dto.AccountRequest;
import com.example.bank.dto.AccountResponse;
import com.example.bank.dto.CustomerRequest;
import com.example.bank.dto.CustomerResponse;
import com.example.bank.dto.MoneyRequest;
import com.example.bank.dto.TransactionResponse;
import com.example.bank.dto.TransferRequest;
import com.example.bank.service.BankService;
import jakarta.validation.Valid;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api")
public class BankController {

    private final BankService bankService;

    public BankController(BankService bankService) {
        this.bankService = bankService;
    }

    @GetMapping("/customers")
    public List<CustomerResponse> customers() {
        return bankService.getCustomers();
    }

    @PostMapping("/customers")
    @ResponseStatus(HttpStatus.CREATED)
    public CustomerResponse createCustomer(@Valid @RequestBody CustomerRequest request) {
        return bankService.createCustomer(request);
    }

    @DeleteMapping("/customers/{customerId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteCustomer(@PathVariable Long customerId) {
        bankService.deleteCustomer(customerId);
    }

    @GetMapping("/accounts")
    public List<AccountResponse> accounts() {
        return bankService.getAccounts();
    }

    @GetMapping("/customers/{customerId}/accounts")
    public List<AccountResponse> customerAccounts(@PathVariable Long customerId) {
        return bankService.getCustomerAccounts(customerId);
    }

    @PostMapping("/accounts")
    @ResponseStatus(HttpStatus.CREATED)
    public AccountResponse openAccount(@Valid @RequestBody AccountRequest request) {
        return bankService.openAccount(request);
    }

    @PostMapping("/accounts/{accountId}/deposit")
    public AccountResponse deposit(@PathVariable Long accountId, @Valid @RequestBody MoneyRequest request) {
        return bankService.deposit(accountId, request);
    }

    @PostMapping("/accounts/{accountId}/withdraw")
    public AccountResponse withdraw(@PathVariable Long accountId, @Valid @RequestBody MoneyRequest request) {
        return bankService.withdraw(accountId, request);
    }

    @PostMapping("/transfers")
    public List<AccountResponse> transfer(@Valid @RequestBody TransferRequest request) {
        return bankService.transfer(request);
    }

    @GetMapping("/accounts/{accountId}/transactions")
    public List<TransactionResponse> transactions(@PathVariable Long accountId) {
        return bankService.getTransactions(accountId);
    }

    @GetMapping("/customers/{customerId}/accounts/{accountId}/transactions")
    public List<TransactionResponse> customerTransactions(
            @PathVariable Long customerId,
            @PathVariable Long accountId
    ) {
        return bankService.getCustomerTransactions(customerId, accountId);
    }
}
