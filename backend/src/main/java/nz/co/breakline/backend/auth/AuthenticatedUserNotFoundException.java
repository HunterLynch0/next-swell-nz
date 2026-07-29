package nz.co.breakline.backend.auth;

public class AuthenticatedUserNotFoundException extends RuntimeException {

    public AuthenticatedUserNotFoundException() {
        super("Authenticated user is unavailable");
    }
}
