package nz.co.breakline.backend.spot;

public record SurfSpotResponse(
        Long id,
        String slug,
        String name,
        String region,
        String subregion,
        BreakType breakType,
        Double latitude,
        Double longitude,
        SpotType spotType,
        SpotVisibility visibility
) {
}
