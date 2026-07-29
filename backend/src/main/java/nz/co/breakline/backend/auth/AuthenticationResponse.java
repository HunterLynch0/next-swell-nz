package nz.co.breakline.backend.auth;

public record AuthenticationResponse(
        String accessToken,
        String tokenType,
        long expiresIn,
        AuthenticatedUserResponse user
) {
}
