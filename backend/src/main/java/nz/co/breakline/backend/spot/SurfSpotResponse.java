package nz.co.breakline.backend.spot;

public record SurfSpotResponse(
        Long id,
        String slug,
        String name,
        String region,
        Double latitude,
        Double longitude,
        SpotType spotType,
        SpotVisibility visibility
) {
}
