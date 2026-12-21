package com.totalmoda.customer.service;

import com.totalmoda.customer.dto.request.CreateCustomerRequest;
import com.totalmoda.customer.dto.request.UpdateCustomerRequest;
import com.totalmoda.customer.dto.response.CustomerResponse;
import com.totalmoda.customer.entity.Customer;
import com.totalmoda.customer.exception.ResourceNotFoundException;
import com.totalmoda.customer.repository.CustomerRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.UUID;

@Service
@RequiredArgsConstructor
@Slf4j
public class CustomerService {

    private final CustomerRepository customerRepository;

    @Transactional
    public CustomerResponse create(CreateCustomerRequest request) {
        Customer customer = Customer.builder()
                .fullName(request.getFullName())
                .documentId(request.getDocumentId())
                .phone(request.getPhone())
                .email(request.getEmail())
                .creditLimit(request.getCreditLimit())
                .currentBalance(BigDecimal.ZERO)
                .active(true)
                .build();
        // saveAndFlush: @CreationTimestamp/@UpdateTimestamp only populate the
        // in-memory entity when Hibernate executes the INSERT, which a plain
        // save() defers until commit — without the flush, createdAt/updatedAt
        // would be null in this response.
        return CustomerResponse.from(customerRepository.saveAndFlush(customer));
    }

    @Transactional(readOnly = true)
    public CustomerResponse getById(UUID id) {
        return CustomerResponse.from(findOrThrow(id));
    }

    @Transactional(readOnly = true)
    public Page<CustomerResponse> search(String search, Pageable pageable) {
        return customerRepository.search(search, pageable).map(CustomerResponse::from);
    }

    @Transactional
    public CustomerResponse update(UUID id, UpdateCustomerRequest request) {
        Customer customer = findOrThrow(id);
        customer.setFullName(request.getFullName());
        customer.setDocumentId(request.getDocumentId());
        customer.setPhone(request.getPhone());
        customer.setEmail(request.getEmail());
        customer.setCreditLimit(request.getCreditLimit());
        return CustomerResponse.from(customerRepository.saveAndFlush(customer));
    }

    @Transactional
    public void deactivate(UUID id) {
        Customer customer = findOrThrow(id);
        customer.setActive(false);
        customerRepository.save(customer);
    }

    Customer findOrThrow(UUID id) {
        return customerRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Customer not found: " + id));
    }
}
