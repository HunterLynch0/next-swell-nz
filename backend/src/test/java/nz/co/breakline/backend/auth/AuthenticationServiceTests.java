package nz.co.breakline.backend.auth;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.time.OffsetDateTime;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

class AuthenticationServiceTests {

    private AppUserRepository repository;
    private PasswordEncoder passwordEncoder;
    private JwtTokenService tokenService;
    private AuthenticationService service;

    @BeforeEach
    void setUp() {
        repository = mock(AppUserRepository.class);
        passwordEncoder = new BCryptPasswordEncoder(4);
        tokenService = mock(JwtTokenService.class);
        service = new AuthenticationService(repository, passwordEncoder, tokenService);
    }

    @Test
    void registersNormalisedUserAndHashesPassword() {
        RegistrationRequest request = new RegistrationRequest(
                "  Surfer@Example.COM ",
                "secure-password",
                " Hunter "
        );
        AppUser savedUser = user(7L, "surfer@example.com", "encoded", "Hunter");
        when(repository.save(any(AppUser.class))).thenReturn(savedUser);
        when(tokenService.issueToken(savedUser)).thenReturn(authenticationResponse(savedUser));

        AuthenticationResponse response = service.register(request);

        ArgumentCaptor<AppUser> captor = ArgumentCaptor.forClass(AppUser.class);
        verify(repository).save(captor.capture());
        AppUser pendingUser = captor.getValue();
        assertThat(pendingUser.getEmail()).isEqualTo("surfer@example.com");
        assertThat(pendingUser.getDisplayName()).isEqualTo("Hunter");
        assertThat(pendingUser.getPasswordHash()).isNotEqualTo("secure-password");
        assertThat(passwordEncoder.matches(
                "secure-password",
                pendingUser.getPasswordHash()
        )).isTrue();
        assertThat(response.user().id()).isEqualTo(7L);
    }

    @Test
    void duplicateRegistrationReturnsConflictBehaviourWithoutHashing() {
        when(repository.existsByEmail("surfer@example.com")).thenReturn(true);

        assertThatThrownBy(() -> service.register(new RegistrationRequest(
                "SURFER@example.com",
                "secure-password",
                "Hunter"
        ))).isInstanceOf(DuplicateEmailException.class);

        verify(repository, never()).save(any());
    }

    @Test
    void logsInWithValidCredentials() {
        String hash = passwordEncoder.encode("secure-password");
        AppUser user = user(4L, "surfer@example.com", hash, "Hunter");
        when(repository.findByEmail("surfer@example.com")).thenReturn(Optional.of(user));
        when(tokenService.issueToken(user)).thenReturn(authenticationResponse(user));

        AuthenticationResponse response = service.login(
                new LoginRequest(" Surfer@Example.com ", "secure-password")
        );

        assertThat(response.accessToken()).isEqualTo("signed-token");
        assertThat(response.user().email()).isEqualTo("surfer@example.com");
    }

    @Test
    void invalidCredentialsUseOneGenericFailure() {
        String hash = passwordEncoder.encode("correct-password");
        AppUser user = user(4L, "surfer@example.com", hash, "Hunter");
        when(repository.findByEmail("surfer@example.com")).thenReturn(Optional.of(user));

        assertThatThrownBy(() -> service.login(
                new LoginRequest("surfer@example.com", "wrong-password")
        )).isInstanceOf(InvalidCredentialsException.class)
                .hasMessage("Invalid email or password");

        assertThatThrownBy(() -> service.login(
                new LoginRequest("missing@example.com", "wrong-password")
        )).isInstanceOf(InvalidCredentialsException.class)
                .hasMessage("Invalid email or password");
    }

    @Test
    void returnsAuthenticatedUserByTokenSubject() {
        AppUser user = user(4L, "surfer@example.com", "hash", "Hunter");
        when(repository.findById(4L)).thenReturn(Optional.of(user));

        assertThat(service.getAuthenticatedUser("4"))
                .isEqualTo(new AuthenticatedUserResponse(
                        4L,
                        "surfer@example.com",
                        "Hunter"
                ));
    }

    private static AppUser user(
            Long id,
            String email,
            String passwordHash,
            String displayName
    ) {
        return new AppUser(
                id,
                email,
                passwordHash,
                displayName,
                OffsetDateTime.parse("2026-01-01T00:00:00Z")
        );
    }

    private static AuthenticationResponse authenticationResponse(AppUser user) {
        return new AuthenticationResponse(
                "signed-token",
                "Bearer",
                3600,
                AuthenticatedUserResponse.from(user)
        );
    }
}
