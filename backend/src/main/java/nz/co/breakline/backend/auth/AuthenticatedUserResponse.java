package nz.co.breakline.backend.auth;

public record AuthenticatedUserResponse(
        Long id,
        String email,
        String displayName
) {
    static AuthenticatedUserResponse from(AppUser user) {
        return new AuthenticatedUserResponse(
                user.getId(),
                user.getEmail(),
                user.getDisplayName()
        );
    }
}
