package nz.co.breakline.backend.favourite;

import nz.co.breakline.backend.spot.SpotType;
import nz.co.breakline.backend.spot.SpotVisibility;
import nz.co.breakline.backend.spot.SurfSpot;
import nz.co.breakline.backend.spot.BreakType;

public record FavouriteSpotResponse(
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
    static FavouriteSpotResponse from(SurfSpot spot) {
        return new FavouriteSpotResponse(
                spot.getId(),
                spot.getSlug(),
                spot.getName(),
                spot.getRegion(),
                spot.getSubregion(),
                spot.getBreakType(),
                spot.getLatitude(),
                spot.getLongitude(),
                spot.getSpotType(),
                spot.getVisibility()
        );
    }
}
