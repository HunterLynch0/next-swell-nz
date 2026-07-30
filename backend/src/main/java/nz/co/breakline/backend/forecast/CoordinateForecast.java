package nz.co.breakline.backend.forecast;

import java.time.OffsetDateTime;
import java.util.List;

record CoordinateForecast(
        ForecastLocationResponse marineGridLocation,
        ForecastLocationResponse weatherGridLocation,
        String timezone,
        OffsetDateTime retrievedAt,
        List<ForecastHourResponse> hourly
) {
}
