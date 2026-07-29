package nz.co.breakline.backend.auth;

public class DuplicateEmailException extends RuntimeException {

    public DuplicateEmailException() {
        super("An account with that email already exists");
    }
}
