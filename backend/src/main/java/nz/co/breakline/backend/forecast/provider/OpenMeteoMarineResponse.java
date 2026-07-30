package nz.co.breakline.backend.forecast.provider;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import com.fasterxml.jackson.annotation.JsonProperty;

import java.util.List;

@JsonIgnoreProperties(ignoreUnknown = true)
public record OpenMeteoMarineResponse(
        Double latitude,
        Double longitude,
        String timezone,
        @JsonProperty("utc_offset_seconds") Integer utcOffsetSeconds,
        Hourly hourly
) {

    @JsonIgnoreProperties(ignoreUnknown = true)
    public record Hourly(
            List<String> time,
            @JsonProperty("wave_height") List<Double> waveHeight,
            @JsonProperty("wave_direction") List<Integer> waveDirection,
            @JsonProperty("wave_period") List<Double> wavePeriod,
            @JsonProperty("swell_wave_height") List<Double> swellWaveHeight,
            @JsonProperty("swell_wave_direction") List<Integer> swellWaveDirection,
            @JsonProperty("swell_wave_period") List<Double> swellWavePeriod,
            @JsonProperty("swell_wave_peak_period") List<Double> swellWavePeakPeriod,
            @JsonProperty("secondary_swell_wave_height")
            List<Double> secondarySwellWaveHeight,
            @JsonProperty("secondary_swell_wave_direction")
            List<Integer> secondarySwellWaveDirection,
            @JsonProperty("secondary_swell_wave_period")
            List<Double> secondarySwellWavePeriod,
            @JsonProperty("sea_surface_temperature")
            List<Double> seaSurfaceTemperature
    ) {
    }
}
