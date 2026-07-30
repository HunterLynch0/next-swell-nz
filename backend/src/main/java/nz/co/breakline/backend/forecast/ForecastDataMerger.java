package nz.co.breakline.backend.forecast;

import nz.co.breakline.backend.forecast.provider.OpenMeteoMarineResponse;
import nz.co.breakline.backend.forecast.provider.OpenMeteoWeatherResponse;
import org.springframework.stereotype.Component;

import java.time.Clock;
import java.time.DateTimeException;
import java.time.Instant;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.time.format.DateTimeParseException;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

@Component
class ForecastDataMerger {

    private final ForecastConfigurationProperties properties;
    private final Clock clock;

    ForecastDataMerger(
            ForecastConfigurationProperties properties,
            Clock clock
    ) {
        this.properties = properties;
        this.clock = clock;
    }

    CoordinateForecast merge(
            OpenMeteoMarineResponse marine,
            OpenMeteoWeatherResponse weather
    ) {
        ForecastLocationResponse marineGrid = gridLocation(
                marine.latitude(),
                marine.longitude()
        );
        ForecastLocationResponse weatherGrid = gridLocation(
                weather.latitude(),
                weather.longitude()
        );
        Map<Instant, MarinePoint> marinePoints = marinePoints(marine);
        Map<Instant, WeatherPoint> weatherPoints = weatherPoints(weather);

        List<ForecastHourResponse> hourly = new ArrayList<>();
        marinePoints.keySet().stream()
                .filter(weatherPoints::containsKey)
                .sorted()
                .forEach(instant -> {
                    MarinePoint marinePoint = marinePoints.get(instant);
                    WeatherPoint weatherPoint = weatherPoints.get(instant);
                    hourly.add(new ForecastHourResponse(
                            instant.atZone(properties.timezone()).toOffsetDateTime(),
                            marinePoint.waveHeight(),
                            marinePoint.waveDirection(),
                            marinePoint.wavePeriod(),
                            marinePoint.swellHeight(),
                            marinePoint.swellDirection(),
                            marinePoint.swellPeriod(),
                            marinePoint.swellPeakPeriod(),
                            marinePoint.secondarySwellHeight(),
                            marinePoint.secondarySwellDirection(),
                            marinePoint.secondarySwellPeriod(),
                            weatherPoint.windSpeed(),
                            weatherPoint.windDirection(),
                            weatherPoint.windGusts(),
                            weatherPoint.weatherCode(),
                            marinePoint.seaSurfaceTemperature()
                    ));
                });

        if (hourly.isEmpty()) {
            throw new ForecastDataException(
                    "Forecast providers returned no shared usable timestamps"
            );
        }

        return new CoordinateForecast(
                marineGrid,
                weatherGrid,
                properties.timezone().getId(),
                clock.instant()
                        .atZone(properties.timezone())
                        .toOffsetDateTime(),
                List.copyOf(hourly)
        );
    }

    private static Map<Instant, MarinePoint> marinePoints(
            OpenMeteoMarineResponse response
    ) {
        if (response == null || response.hourly() == null) {
            throw new ForecastDataException(
                    "Marine provider returned no hourly forecast"
            );
        }

        OpenMeteoMarineResponse.Hourly hourly = response.hourly();
        List<String> times = requiredTimes(hourly.time(), "Marine");
        ZoneId zone = providerZone(response.timezone(), "Marine");
        Map<Instant, MarinePoint> points = new HashMap<>();

        for (int index = 0; index < times.size(); index++) {
            Instant instant = parseInstant(times.get(index), zone);
            if (instant == null) {
                continue;
            }

            MarinePoint point = new MarinePoint(
                    valueAt(hourly.waveHeight(), index),
                    valueAt(hourly.waveDirection(), index),
                    valueAt(hourly.wavePeriod(), index),
                    valueAt(hourly.swellWaveHeight(), index),
                    valueAt(hourly.swellWaveDirection(), index),
                    valueAt(hourly.swellWavePeriod(), index),
                    valueAt(hourly.swellWavePeakPeriod(), index),
                    valueAt(hourly.secondarySwellWaveHeight(), index),
                    valueAt(hourly.secondarySwellWaveDirection(), index),
                    valueAt(hourly.secondarySwellWavePeriod(), index),
                    valueAt(hourly.seaSurfaceTemperature(), index)
            );
            if (point.hasData()) {
                points.put(instant, point);
            }
        }

        if (points.isEmpty()) {
            throw new ForecastDataException(
                    "Marine provider returned no usable hourly forecast"
            );
        }
        return points;
    }

    private static Map<Instant, WeatherPoint> weatherPoints(
            OpenMeteoWeatherResponse response
    ) {
        if (response == null || response.hourly() == null) {
            throw new ForecastDataException(
                    "Weather provider returned no hourly forecast"
            );
        }

        OpenMeteoWeatherResponse.Hourly hourly = response.hourly();
        List<String> times = requiredTimes(hourly.time(), "Weather");
        ZoneId zone = providerZone(response.timezone(), "Weather");
        Map<Instant, WeatherPoint> points = new HashMap<>();

        for (int index = 0; index < times.size(); index++) {
            Instant instant = parseInstant(times.get(index), zone);
            if (instant == null) {
                continue;
            }

            WeatherPoint point = new WeatherPoint(
                    valueAt(hourly.windSpeed(), index),
                    valueAt(hourly.windDirection(), index),
                    valueAt(hourly.windGusts(), index),
                    valueAt(hourly.weatherCode(), index)
            );
            if (point.hasData()) {
                points.put(instant, point);
            }
        }

        if (points.isEmpty()) {
            throw new ForecastDataException(
                    "Weather provider returned no usable hourly forecast"
            );
        }
        return points;
    }

    private static ForecastLocationResponse gridLocation(
            Double latitude,
            Double longitude
    ) {
        if (latitude == null
                || longitude == null
                || !Double.isFinite(latitude)
                || !Double.isFinite(longitude)) {
            throw new ForecastDataException(
                    "Forecast provider returned an invalid grid location"
            );
        }
        return new ForecastLocationResponse(latitude, longitude);
    }

    private static List<String> requiredTimes(
            List<String> times,
            String providerName
    ) {
        if (times == null || times.isEmpty()) {
            throw new ForecastDataException(
                    providerName + " provider returned no forecast timestamps"
            );
        }
        return times;
    }

    private static ZoneId providerZone(String timezone, String providerName) {
        try {
            if (timezone == null || timezone.isBlank()) {
                throw new DateTimeException("Missing timezone");
            }
            return ZoneId.of(timezone);
        } catch (DateTimeException exception) {
            throw new ForecastDataException(
                    providerName + " provider returned an invalid timezone"
            );
        }
    }

    private static Instant parseInstant(String time, ZoneId zone) {
        try {
            if (time == null) {
                return null;
            }
            return LocalDateTime.parse(time).atZone(zone).toInstant();
        } catch (DateTimeParseException exception) {
            return null;
        }
    }

    private static <T> T valueAt(List<T> values, int index) {
        if (values == null || index >= values.size()) {
            return null;
        }
        return values.get(index);
    }

    private record MarinePoint(
            Double waveHeight,
            Integer waveDirection,
            Double wavePeriod,
            Double swellHeight,
            Integer swellDirection,
            Double swellPeriod,
            Double swellPeakPeriod,
            Double secondarySwellHeight,
            Integer secondarySwellDirection,
            Double secondarySwellPeriod,
            Double seaSurfaceTemperature
    ) {
        private boolean hasData() {
            return waveHeight != null
                    || waveDirection != null
                    || wavePeriod != null
                    || swellHeight != null
                    || swellDirection != null
                    || swellPeriod != null
                    || swellPeakPeriod != null
                    || secondarySwellHeight != null
                    || secondarySwellDirection != null
                    || secondarySwellPeriod != null
                    || seaSurfaceTemperature != null;
        }
    }

    private record WeatherPoint(
            Double windSpeed,
            Integer windDirection,
            Double windGusts,
            Integer weatherCode
    ) {
        private boolean hasData() {
            return windSpeed != null
                    || windDirection != null
                    || windGusts != null
                    || weatherCode != null;
        }
    }
}
