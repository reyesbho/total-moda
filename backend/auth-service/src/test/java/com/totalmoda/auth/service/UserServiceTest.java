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
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.util.Optional;
import java.util.UUID;

import static org.assertj.core.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.BDDMockito.given;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class UserServiceTest {

    @Mock private UserRepository userRepository;
    @Mock private RoleRepository roleRepository;
    @Mock private PasswordEncoder passwordEncoder;
    @Mock private SessionRepository sessionRepository;

    @InjectMocks
    private UserService userService;

    private Role cajeroRole;
    private User existingUser;

    @BeforeEach
    void setUp() {
        cajeroRole = mock(Role.class);
        // lenient: stub compartido; no todas las pruebas llegan a leer el rol
        lenient().when(cajeroRole.getName()).thenReturn("CAJERO");

        existingUser = User.builder()
                .id(UUID.randomUUID())
                .email("cajero@test.com")
                .password("$2a$10$hashed")
                .fullName("Cajero Test")
                .role(cajeroRole)
                .active(true)
                .build();
    }

    @Test
    void createUser_success_returnsUserResponse() {
        CreateUserRequest request = new CreateUserRequest(
                "nuevo@test.com", "password123", "Nuevo Usuario", "CAJERO");

        given(userRepository.existsByEmail("nuevo@test.com")).willReturn(false);
        given(roleRepository.findByName("CAJERO")).willReturn(Optional.of(cajeroRole));
        given(passwordEncoder.encode("password123")).willReturn("$2a$10$encoded");
        given(userRepository.saveAndFlush(any(User.class))).willAnswer(inv -> {
            User u = inv.getArgument(0);
            return User.builder()
                    .id(UUID.randomUUID())
                    .email(u.getEmail())
                    .password(u.getPassword())
                    .fullName(u.getFullName())
                    .role(cajeroRole)
                    .active(true)
                    .build();
        });

        UserResponse response = userService.createUser(request);

        assertThat(response.email()).isEqualTo("nuevo@test.com");
        assertThat(response.fullName()).isEqualTo("Nuevo Usuario");
        assertThat(response.role()).isEqualTo("CAJERO");
        assertThat(response.active()).isTrue();
        verify(passwordEncoder).encode("password123");
    }

    @Test
    void createUser_emailAlreadyExists_throwsConflict() {
        CreateUserRequest request = new CreateUserRequest(
                "cajero@test.com", "password123", "Cajero", "CAJERO");
        given(userRepository.existsByEmail("cajero@test.com")).willReturn(true);

        assertThatThrownBy(() -> userService.createUser(request))
                .isInstanceOf(EmailAlreadyExistsException.class);
        verify(userRepository, never()).saveAndFlush(any());
    }

    @Test
    void createUser_normalizesEmailToLowercase() {
        CreateUserRequest request = new CreateUserRequest(
                "UPPER@TEST.COM", "password123", "Upper", "CAJERO");
        given(userRepository.existsByEmail("upper@test.com")).willReturn(false);
        given(roleRepository.findByName("CAJERO")).willReturn(Optional.of(cajeroRole));
        given(passwordEncoder.encode(anyString())).willReturn("$2a$10$encoded");
        given(userRepository.saveAndFlush(any())).willAnswer(inv -> {
            User u = inv.getArgument(0);
            return User.builder().id(UUID.randomUUID()).email(u.getEmail())
                    .password(u.getPassword()).fullName(u.getFullName())
                    .role(cajeroRole).active(true).build();
        });

        UserResponse response = userService.createUser(request);

        assertThat(response.email()).isEqualTo("upper@test.com");
    }

    @Test
    void getUserById_notFound_throwsUserNotFoundException() {
        UUID id = UUID.randomUUID();
        given(userRepository.findById(id)).willReturn(Optional.empty());

        assertThatThrownBy(() -> userService.getUserById(id))
                .isInstanceOf(UserNotFoundException.class);
    }

    @Test
    void getUserById_found_returnsUserResponse() {
        given(userRepository.findById(existingUser.getId())).willReturn(Optional.of(existingUser));

        UserResponse response = userService.getUserById(existingUser.getId());

        assertThat(response.id()).isEqualTo(existingUser.getId());
        assertThat(response.email()).isEqualTo("cajero@test.com");
    }

    @Test
    void updateUser_fullNameOnly_updatesName() {
        UpdateUserRequest request = new UpdateUserRequest("Nuevo Nombre", null, null, null);
        given(userRepository.findById(existingUser.getId())).willReturn(Optional.of(existingUser));
        given(userRepository.saveAndFlush(any())).willAnswer(inv -> inv.getArgument(0));

        UserResponse response = userService.updateUser(existingUser.getId(), request);

        assertThat(response.fullName()).isEqualTo("Nuevo Nombre");
        verify(passwordEncoder, never()).encode(anyString());
    }

    @Test
    void updateUser_password_encodesNewPassword() {
        UpdateUserRequest request = new UpdateUserRequest(null, "newpassword123", null, null);
        given(userRepository.findById(existingUser.getId())).willReturn(Optional.of(existingUser));
        given(passwordEncoder.encode("newpassword123")).willReturn("$2a$10$newHash");
        given(userRepository.saveAndFlush(any())).willAnswer(inv -> inv.getArgument(0));

        userService.updateUser(existingUser.getId(), request);

        verify(passwordEncoder).encode("newpassword123");
        verify(sessionRepository).revokeAllActiveByUserId(eq(existingUser.getId()), any());
    }

    @Test
    void updateUser_email_updatesAndNormalizesEmail() {
        UpdateUserRequest request = new UpdateUserRequest(null, null, null, "Nuevo@Test.com");
        given(userRepository.findById(existingUser.getId())).willReturn(Optional.of(existingUser));
        given(userRepository.existsByEmail("nuevo@test.com")).willReturn(false);
        given(userRepository.saveAndFlush(any())).willAnswer(inv -> inv.getArgument(0));

        UserResponse response = userService.updateUser(existingUser.getId(), request);

        assertThat(response.email()).isEqualTo("nuevo@test.com");
    }

    @Test
    void updateUser_emailTakenByAnotherUser_throwsConflict() {
        UpdateUserRequest request = new UpdateUserRequest(null, null, null, "otro@test.com");
        given(userRepository.findById(existingUser.getId())).willReturn(Optional.of(existingUser));
        given(userRepository.existsByEmail("otro@test.com")).willReturn(true);

        assertThatThrownBy(() -> userService.updateUser(existingUser.getId(), request))
                .isInstanceOf(EmailAlreadyExistsException.class);
        verify(userRepository, never()).saveAndFlush(any());
    }

    @Test
    void updateUser_sameEmail_doesNotCheckUniqueness() {
        UpdateUserRequest request = new UpdateUserRequest(null, null, null, "cajero@test.com");
        given(userRepository.findById(existingUser.getId())).willReturn(Optional.of(existingUser));
        given(userRepository.saveAndFlush(any())).willAnswer(inv -> inv.getArgument(0));

        userService.updateUser(existingUser.getId(), request);

        verify(userRepository, never()).existsByEmail(anyString());
    }

    @Test
    void deactivateUser_setsActiveFalse() {
        given(userRepository.findById(existingUser.getId())).willReturn(Optional.of(existingUser));
        given(userRepository.save(any())).willAnswer(inv -> inv.getArgument(0));

        userService.deactivateUser(existingUser.getId());

        assertThat(existingUser.isActive()).isFalse();
        verify(userRepository).save(existingUser);
    }

    @Test
    void deactivateUser_notFound_throwsUserNotFoundException() {
        UUID id = UUID.randomUUID();
        given(userRepository.findById(id)).willReturn(Optional.empty());

        assertThatThrownBy(() -> userService.deactivateUser(id))
                .isInstanceOf(UserNotFoundException.class);
    }
}
