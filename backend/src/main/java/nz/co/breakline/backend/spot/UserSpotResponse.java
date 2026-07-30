package nz.co.breakline.backend.spot;

import java.time.OffsetDateTime;

public record UserSpotResponse(
        Long id,
        String slug,
        String name,
        String region,
        Double latitude,
        Double longitude,
        SpotType spotType,
        SpotVisibility visibility,
        OffsetDateTime createdAt,
        OffsetDateTime updatedAt
) {
    static UserSpotResponse from(SurfSpot spot) {
        return new UserSpotResponse(
                spot.getId(),
                spot.getSlug(),
                spot.getName(),
                spot.getRegion(),
                spot.getLatitude(),
                spot.getLongitude(),
                spot.getSpotType(),
                spot.getVisibility(),
                spot.getCreatedAt(),
                spot.getUpdatedAt()
        );
    }
}
