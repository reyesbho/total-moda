package com.totalmoda.auth.service;

import com.totalmoda.auth.dto.request.CreateUserRequest;
import com.totalmoda.auth.dto.request.UpdateUserRequest;
import com.totalmoda.auth.dto.response.UserResponse;
import com.totalmoda.auth.entity.Role;
import com.totalmoda.auth.entity.User;
import com.totalmoda.auth.exception.EmailAlreadyExistsException;
import com.totalmoda.auth.exception.UserNotFoundException;
import com.totalmoda.auth.repository.RoleRepository;
import com.totalmoda.auth.repository.SessionRepository;
import com.totalmoda.auth.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class UserService {

    private final UserRepository userRepository;
    private final RoleRepository roleRepository;
    private final PasswordEncoder passwordEncoder;
    private final SessionRepository sessionRepository;

    @Transactional(readOnly = true)
    public Page<UserResponse> listUsers(Pageable pageable) {
        return userRepository.findAll(pageable).map(UserResponse::from);
    }

    @Transactional(readOnly = true)
    public UserResponse getUserById(UUID id) {
        return UserResponse.from(findOrThrow(id));
    }

    @Transactional(readOnly = true)
    public UserResponse getCurrentUser(String userId) {
        return getUserById(UUID.fromString(userId));
    }

    @Transactional
    public UserResponse createUser(CreateUserRequest request) {
        String email = request.getEmail().toLowerCase();
        if (userRepository.existsByEmail(email)) {
            throw new EmailAlreadyExistsException(email);
        }

        Role role = findRoleOrThrow(request.getRole());

        User user = User.builder()
                .email(email)
                .password(passwordEncoder.encode(request.getPassword()))
                .fullName(request.getFullName())
                .role(role)
                .active(true)
                .build();

        // saveAndFlush (no save): @CreationTimestamp/@UpdateTimestamp only
        // populate the in-memory entity when Hibernate actually executes the
        // INSERT, which a plain save() defers until transaction commit. Without
        // the flush, createdAt/updatedAt would be null in this response.
        return UserResponse.from(userRepository.saveAndFlush(user));
    }

    @Transactional
    public UserResponse updateUser(UUID id, UpdateUserRequest request) {
        User user = findOrThrow(id);

        if (request.getEmail() != null) {
            String email = request.getEmail().toLowerCase();
            if (!email.equals(user.getEmail()) && userRepository.existsByEmail(email)) {
                throw new EmailAlreadyExistsException(email);
            }
            user.setEmail(email);
        }
        if (request.getFullName() != null) {
            user.setFullName(request.getFullName());
        }
        if (request.getPassword() != null) {
            user.setPassword(passwordEncoder.encode(request.getPassword()));
            // Quien tuviera la contraseña anterior pierde también sus tokens vigentes.
            sessionRepository.revokeAllActiveByUserId(user.getId(), Instant.now());
        }
        if (request.getRole() != null) {
            user.setRole(findRoleOrThrow(request.getRole()));
        }

        return UserResponse.from(userRepository.saveAndFlush(user));
    }

    @Transactional
    public void deactivateUser(UUID id) {
        User user = findOrThrow(id);
        user.setActive(false);
        userRepository.save(user);
    }

    private User findOrThrow(UUID id) {
        return userRepository.findById(id)
                .orElseThrow(() -> new UserNotFoundException(id));
    }

    private Role findRoleOrThrow(String roleName) {
        return roleRepository.findByName(roleName)
                .orElseThrow(() -> new IllegalArgumentException("Rol inválido: " + roleName));
    }
}
