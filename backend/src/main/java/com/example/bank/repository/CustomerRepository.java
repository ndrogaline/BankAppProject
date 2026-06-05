package com.example.bank.repository;

import com.example.bank.model.Customer;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface CustomerRepository extends JpaRepository<Customer, Long> {
    boolean existsByEmail(String email);

    boolean existsByUsername(String username);

    Optional<Customer> findByUsername(String username);
}
