package nz.co.breakline.backend.forecast.provider;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import com.fasterxml.jackson.annotation.JsonProperty;

import java.util.List;

@JsonIgnoreProperties(ignoreUnknown = true)
public record OpenMeteoWeatherResponse(
        Double latitude,
        Double longitude,
        String timezone,
        @JsonProperty("utc_offset_seconds") Integer utcOffsetSeconds,
        Hourly hourly
) {

    @JsonIgnoreProperties(ignoreUnknown = true)
    public record Hourly(
            List<String> time,
            @JsonProperty("wind_speed_10m") List<Double> windSpeed,
            @JsonProperty("wind_direction_10m") List<Integer> windDirection,
            @JsonProperty("wind_gusts_10m") List<Double> windGusts,
            @JsonProperty("weather_code") List<Integer> weatherCode
    ) {
    }
}
