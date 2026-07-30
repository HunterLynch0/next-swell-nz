package nz.co.breakline.backend.forecast;

import java.time.OffsetDateTime;

public record ForecastHourResponse(
        OffsetDateTime time,
        Double waveHeightMetres,
        Integer waveDirectionDegrees,
        Double wavePeriodSeconds,
        Double swellHeightMetres,
        Integer swellDirectionDegrees,
        Double swellPeriodSeconds,
        Double swellPeakPeriodSeconds,
        Double secondarySwellHeightMetres,
        Integer secondarySwellDirectionDegrees,
        Double secondarySwellPeriodSeconds,
        Double windSpeedKnots,
        Integer windDirectionDegrees,
        Double windGustKnots,
        Integer weatherCode,
        Double seaSurfaceTemperatureCelsius
) {
}
