package com.example.bank.service;

import com.example.bank.dto.AuthResponse;
import com.example.bank.dto.LoginRequest;
import com.example.bank.exception.BadRequestException;
import com.example.bank.model.Customer;
import com.example.bank.repository.CustomerRepository;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class AuthService {

    private final CustomerRepository customerRepository;
    private final String adminUsername;
    private final String adminPassword;
    private final PasswordEncoder passwordEncoder = new BCryptPasswordEncoder();

    public AuthService(
            CustomerRepository customerRepository,
            @Value("${app.admin.username:admin}") String adminUsername,
            @Value("${app.admin.password:admin123}") String adminPassword
    ) {
        this.customerRepository = customerRepository;
        this.adminUsername = adminUsername;
        this.adminPassword = adminPassword;
    }

    @Transactional(readOnly = true)
    public AuthResponse login(LoginRequest request) {
        if (isAdminCredential(request)) {
            return new AuthResponse("ADMIN", null, "Administrator");
        }
        return userLogin(request);
    }

    private boolean isAdminCredential(LoginRequest request) {
        return adminUsername.equals(request.username().trim()) && adminPassword.equals(request.password());
    }

    private AuthResponse userLogin(LoginRequest request) {
        String username = request.username().trim().toLowerCase();
        Customer customer = customerRepository.findByUsername(username)
                .orElseThrow(() -> new BadRequestException("Invalid user credentials."));
        if (customer.getPasswordHash() == null || !passwordEncoder.matches(request.password(), customer.getPasswordHash())) {
            throw new BadRequestException("Invalid user credentials.");
        }
        return new AuthResponse("USER", customer.getId(), customer.getFullName());
    }
}
