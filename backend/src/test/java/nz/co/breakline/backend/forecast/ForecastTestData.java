package nz.co.breakline.backend.forecast;

import nz.co.breakline.backend.forecast.provider.OpenMeteoMarineResponse;
import nz.co.breakline.backend.forecast.provider.OpenMeteoWeatherResponse;

import java.net.URI;
import java.time.Duration;
import java.time.OffsetDateTime;
import java.time.ZoneId;
import java.util.List;

final class ForecastTestData {

    private ForecastTestData() {
    }

    static ForecastConfigurationProperties properties() {
        return new ForecastConfigurationProperties(
                URI.create("https://marine.example.test/v1/marine"),
                URI.create("https://weather.example.test/v1/forecast"),
                ZoneId.of("Pacific/Auckland"),
                7,
                Duration.ofSeconds(2),
                Duration.ofSeconds(5),
                Duration.ofMinutes(30),
                1_000
        );
    }

    static OpenMeteoMarineResponse marine(
            List<String> times,
            List<Double> waveHeights
    ) {
        return new OpenMeteoMarineResponse(
                -38.7,
                178.1,
                "Pacific/Auckland",
                43_200,
                new OpenMeteoMarineResponse.Hourly(
                        times,
                        waveHeights,
                        List.of(105, 110),
                        List.of(11.0, 12.0),
                        List.of(1.2, 1.3),
                        List.of(100, 101),
                        List.of(12.0, 13.0),
                        List.of(13.0, 14.0),
                        null,
                        null,
                        null,
                        List.of(15.4, 15.5)
                )
        );
    }

    static OpenMeteoWeatherResponse weather(
            List<String> times,
            List<Double> windSpeeds
    ) {
        return new OpenMeteoWeatherResponse(
                -38.699,
                178.038,
                "Pacific/Auckland",
                43_200,
                new OpenMeteoWeatherResponse.Hourly(
                        times,
                        windSpeeds,
                        List.of(275, 280),
                        List.of(11.0, 12.0),
                        List.of(2, 3)
                )
        );
    }

    static CoordinateForecast coordinateForecast() {
        return new CoordinateForecast(
                new ForecastLocationResponse(-38.7, 178.1),
                new ForecastLocationResponse(-38.699, 178.038),
                "Pacific/Auckland",
                OffsetDateTime.parse("2026-07-30T16:30:00+12:00"),
                List.of(hour())
        );
    }

    static ForecastHourResponse hour() {
        return new ForecastHourResponse(
                OffsetDateTime.parse("2026-07-30T17:00:00+12:00"),
                1.4,
                105,
                11.0,
                1.2,
                100,
                12.0,
                13.0,
                0.4,
                170,
                8.0,
                7.0,
                275,
                11.0,
                2,
                15.4
        );
    }

    static SurfForecastResponse response(long spotId, String spotName) {
        CoordinateForecast coordinate = coordinateForecast();
        return new SurfForecastResponse(
                spotId,
                spotName,
                new ForecastLocationResponse(-38.68, 178.05),
                coordinate.marineGridLocation(),
                coordinate.weatherGridLocation(),
                coordinate.timezone(),
                coordinate.retrievedAt(),
                coordinate.hourly()
        );
    }
}
