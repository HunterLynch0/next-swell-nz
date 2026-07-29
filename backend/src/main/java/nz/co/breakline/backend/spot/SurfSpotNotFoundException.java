package nz.co.breakline.backend.spot;

public class SurfSpotNotFoundException extends RuntimeException {

    public SurfSpotNotFoundException(Long id) {
        super("Surf spot " + id + " was not found");
    }
}
