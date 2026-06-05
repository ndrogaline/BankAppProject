package com.example.bank.service;

import com.example.bank.dto.AccountRequest;
import com.example.bank.dto.AccountResponse;
import com.example.bank.dto.CustomerRequest;
import com.example.bank.dto.CustomerResponse;
import com.example.bank.dto.MoneyRequest;
import com.example.bank.dto.TransactionResponse;
import com.example.bank.dto.TransferRequest;
import com.example.bank.exception.BadRequestException;
import com.example.bank.exception.NotFoundException;
import com.example.bank.model.Account;
import com.example.bank.model.Customer;
import com.example.bank.model.Transaction;
import com.example.bank.model.TransactionType;
import com.example.bank.repository.AccountRepository;
import com.example.bank.repository.CustomerRepository;
import com.example.bank.repository.TransactionRepository;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.security.SecureRandom;
import java.util.Comparator;
import java.util.List;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class BankService {

    private final CustomerRepository customerRepository;
    private final AccountRepository accountRepository;
    private final TransactionRepository transactionRepository;
    private final SecureRandom random = new SecureRandom();
    private final PasswordEncoder passwordEncoder = new BCryptPasswordEncoder();
    private final String adminUsername;

    public BankService(
            CustomerRepository customerRepository,
            AccountRepository accountRepository,
            TransactionRepository transactionRepository,
            @Value("${app.admin.username:admin}") String adminUsername
    ) {
        this.customerRepository = customerRepository;
        this.accountRepository = accountRepository;
        this.transactionRepository = transactionRepository;
        this.adminUsername = adminUsername;
    }

    @Transactional(readOnly = true)
    public List<CustomerResponse> getCustomers() {
        return customerRepository.findAll().stream()
                .sorted(Comparator.comparing(Customer::getCreatedAt).reversed())
                .map(this::toCustomerResponse)
                .toList();
    }

    @Transactional
    public CustomerResponse createCustomer(CustomerRequest request) {
        String email = request.email().trim().toLowerCase();
        String username = request.username().trim().toLowerCase();
        if (customerRepository.existsByEmail(email)) {
            throw new BadRequestException("A customer with that email already exists.");
        }
        if (customerRepository.existsByUsername(username)) {
            throw new BadRequestException("A customer with that username already exists.");
        }
        if (adminUsername.trim().toLowerCase().equals(username)) {
            throw new BadRequestException("That username is reserved for the admin account.");
        }

        Customer customer = new Customer();
        customer.setFullName(request.fullName().trim());
        customer.setEmail(email);
        customer.setUsername(username);
        customer.setPasswordHash(passwordEncoder.encode(request.password()));
        customer.setPhone(request.phone().trim());
        return toCustomerResponse(customerRepository.save(customer));
    }

    @Transactional
    public void deleteCustomer(Long customerId) {
        Customer customer = customerRepository.findById(customerId)
                .orElseThrow(() -> new NotFoundException("Customer not found."));
        List<Account> accounts = accountRepository.findByCustomerId(customer.getId());
        for (Account account : accounts) {
            transactionRepository.deleteByAccountId(account.getId());
        }
        accountRepository.deleteAll(accounts);
        customerRepository.delete(customer);
    }

    @Transactional(readOnly = true)
    public List<AccountResponse> getAccounts() {
        return accountRepository.findAll().stream()
                .sorted(Comparator.comparing(Account::getCreatedAt).reversed())
                .map(this::toAccountResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public List<AccountResponse> getCustomerAccounts(Long customerId) {
        if (!customerRepository.existsById(customerId)) {
            throw new NotFoundException("Customer not found.");
        }
        return accountRepository.findByCustomerId(customerId).stream()
                .sorted(Comparator.comparing(Account::getCreatedAt).reversed())
                .map(this::toAccountResponse)
                .toList();
    }

    @Transactional
    public AccountResponse openAccount(AccountRequest request) {
        Customer customer = customerRepository.findById(request.customerId())
                .orElseThrow(() -> new NotFoundException("Customer not found."));

        Account account = new Account();
        account.setCustomer(customer);
        account.setType(request.type());
        account.setAccountNumber(generateAccountNumber());
        account.setBalance(normalize(request.openingBalance() == null ? BigDecimal.ZERO : request.openingBalance()));

        Account saved = accountRepository.save(account);
        if (saved.getBalance().compareTo(BigDecimal.ZERO) > 0) {
            record(saved, TransactionType.DEPOSIT, saved.getBalance(), "Opening deposit");
        }
        return toAccountResponse(saved);
    }

    @Transactional
    public AccountResponse deposit(Long accountId, MoneyRequest request) {
        Account account = lockedAccount(accountId);
        BigDecimal amount = normalize(request.amount());
        account.setBalance(account.getBalance().add(amount));
        record(account, TransactionType.DEPOSIT, amount, description(request.description(), "Deposit"));
        return toAccountResponse(account);
    }

    @Transactional
    public AccountResponse withdraw(Long accountId, MoneyRequest request) {
        Account account = lockedAccount(accountId);
        BigDecimal amount = normalize(request.amount());
        ensureFunds(account, amount);
        account.setBalance(account.getBalance().subtract(amount));
        record(account, TransactionType.WITHDRAWAL, amount, description(request.description(), "Withdrawal"));
        return toAccountResponse(account);
    }

    @Transactional
    public List<AccountResponse> transfer(TransferRequest request) {
        if (request.fromAccountId().equals(request.toAccountId())) {
            throw new BadRequestException("Transfer accounts must be different.");
        }

        Account from = lockedAccount(Math.min(request.fromAccountId(), request.toAccountId()));
        Account to = lockedAccount(Math.max(request.fromAccountId(), request.toAccountId()));
        if (!from.getId().equals(request.fromAccountId())) {
            Account swap = from;
            from = to;
            to = swap;
        }

        BigDecimal amount = normalize(request.amount());
        ensureFunds(from, amount);

        from.setBalance(from.getBalance().subtract(amount));
        to.setBalance(to.getBalance().add(amount));

        String note = description(request.description(), "Transfer");
        record(from, TransactionType.TRANSFER_OUT, amount, note + " to " + to.getAccountNumber());
        record(to, TransactionType.TRANSFER_IN, amount, note + " from " + from.getAccountNumber());
        return List.of(toAccountResponse(from), toAccountResponse(to));
    }

    @Transactional(readOnly = true)
    public List<TransactionResponse> getTransactions(Long accountId) {
        if (!accountRepository.existsById(accountId)) {
            throw new NotFoundException("Account not found.");
        }
        return transactionRepository.findByAccountIdOrderByCreatedAtDesc(accountId).stream()
                .map(this::toTransactionResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public List<TransactionResponse> getCustomerTransactions(Long customerId, Long accountId) {
        Account account = accountRepository.findById(accountId)
                .orElseThrow(() -> new NotFoundException("Account not found."));
        if (!account.getCustomer().getId().equals(customerId)) {
            throw new NotFoundException("Account not found for this customer.");
        }
        return transactionRepository.findByAccountIdOrderByCreatedAtDesc(accountId).stream()
                .map(this::toTransactionResponse)
                .toList();
    }

    private Account lockedAccount(Long accountId) {
        return accountRepository.findByIdForUpdate(accountId)
                .orElseThrow(() -> new NotFoundException("Account not found."));
    }

    private void ensureFunds(Account account, BigDecimal amount) {
        if (account.getBalance().compareTo(amount) < 0) {
            throw new BadRequestException("Insufficient funds.");
        }
    }

    private void record(Account account, TransactionType type, BigDecimal amount, String description) {
        Transaction transaction = new Transaction();
        transaction.setAccount(account);
        transaction.setType(type);
        transaction.setAmount(amount);
        transaction.setResultingBalance(account.getBalance());
        transaction.setDescription(description);
        transactionRepository.save(transaction);
    }

    private String generateAccountNumber() {
        String accountNumber;
        do {
            accountNumber = "10" + random.nextLong(1_000_000_000L, 9_999_999_999L);
        } while (accountRepository.existsByAccountNumber(accountNumber));
        return accountNumber;
    }

    private BigDecimal normalize(BigDecimal amount) {
        return amount.setScale(2, RoundingMode.HALF_UP);
    }

    private String description(String provided, String fallback) {
        return provided == null || provided.isBlank() ? fallback : provided.trim();
    }

    private CustomerResponse toCustomerResponse(Customer customer) {
        return new CustomerResponse(
                customer.getId(),
                customer.getFullName(),
                customer.getEmail(),
                customer.getPhone(),
                customer.getCreatedAt()
        );
    }

    private AccountResponse toAccountResponse(Account account) {
        return new AccountResponse(
                account.getId(),
                account.getAccountNumber(),
                account.getType(),
                account.getBalance(),
                account.getCustomer().getId(),
                account.getCustomer().getFullName(),
                account.getCreatedAt()
        );
    }

    private TransactionResponse toTransactionResponse(Transaction transaction) {
        return new TransactionResponse(
                transaction.getId(),
                transaction.getAccount().getId(),
                transaction.getType(),
                transaction.getAmount(),
                transaction.getResultingBalance(),
                transaction.getDescription(),
                transaction.getCreatedAt()
        );
    }
}
