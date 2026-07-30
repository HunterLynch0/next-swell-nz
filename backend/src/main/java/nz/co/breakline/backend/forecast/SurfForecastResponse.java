package nz.co.breakline.backend.forecast;

import java.time.OffsetDateTime;
import java.util.List;

public record SurfForecastResponse(
        Long spotId,
        String spotName,
        ForecastLocationResponse requestedLocation,
        ForecastLocationResponse marineGridLocation,
        ForecastLocationResponse weatherGridLocation,
        String timezone,
        OffsetDateTime retrievedAt,
        List<ForecastHourResponse> hourly
) {
}
