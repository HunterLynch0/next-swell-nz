package nz.co.breakline.backend.forecast;

import nz.co.breakline.backend.forecast.provider.OpenMeteoMarineResponse;
import nz.co.breakline.backend.forecast.provider.OpenMeteoWeatherResponse;
import org.junit.jupiter.api.Test;

import java.time.Clock;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.Arrays;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class ForecastDataMergerTests {

    private final ForecastDataMerger merger = new ForecastDataMerger(
            ForecastTestData.properties(),
            Clock.fixed(
                    Instant.parse("2026-07-30T04:30:00Z"),
                    ZoneOffset.UTC
            )
    );

    @Test
    void mergesByTimestampAndOrdersChronologicallyInsteadOfUsingArrayIndex() {
        OpenMeteoMarineResponse marine = ForecastTestData.marine(
                List.of("2026-07-30T18:00", "2026-07-30T17:00"),
                List.of(1.8, 1.7)
        );
        OpenMeteoWeatherResponse weather = ForecastTestData.weather(
                List.of("2026-07-30T17:00", "2026-07-30T18:00"),
                List.of(7.0, 8.0)
        );

        CoordinateForecast result = merger.merge(marine, weather);

        assertThat(result.hourly()).extracting(ForecastHourResponse::time)
                .containsExactly(
                        java.time.OffsetDateTime.parse(
                                "2026-07-30T17:00:00+12:00"
                        ),
                        java.time.OffsetDateTime.parse(
                                "2026-07-30T18:00:00+12:00"
                        )
                );
        assertThat(result.hourly().get(0).waveHeightMetres()).isEqualTo(1.7);
        assertThat(result.hourly().get(0).windSpeedKnots()).isEqualTo(7.0);
        assertThat(result.retrievedAt())
                .isEqualTo("2026-07-30T16:30:00+12:00");
    }

    @Test
    void usesProviderZoneIdAndEmitsTheCorrectDaylightSavingOffsets() {
        OpenMeteoMarineResponse marine = ForecastTestData.marine(
                List.of("2026-07-30T17:00", "2026-09-27T03:00"),
                List.of(1.4, 1.5)
        );
        OpenMeteoWeatherResponse weather = ForecastTestData.weather(
                List.of("2026-07-30T17:00", "2026-09-27T03:00"),
                List.of(7.0, 8.0)
        );

        CoordinateForecast result = merger.merge(marine, weather);

        assertThat(result.hourly().get(0).time().getOffset().getTotalSeconds())
                .isEqualTo(12 * 60 * 60);
        assertThat(result.hourly().get(1).time().getOffset().getTotalSeconds())
                .isEqualTo(13 * 60 * 60);
    }

    @Test
    void keepsNullValuesAndHandlesMissingOrShortOptionalArrays() {
        OpenMeteoMarineResponse marine = new OpenMeteoMarineResponse(
                -38.7,
                178.1,
                "Pacific/Auckland",
                43_200,
                new OpenMeteoMarineResponse.Hourly(
                        List.of("2026-07-30T17:00", "2026-07-30T18:00"),
                        Arrays.asList(1.4, null),
                        List.of(105),
                        null,
                        List.of(1.2, 1.3),
                        List.of(100, 101),
                        List.of(12.0, 13.0),
                        null,
                        null,
                        null,
                        null,
                        List.of(15.4)
                )
        );
        OpenMeteoWeatherResponse weather = ForecastTestData.weather(
                List.of("2026-07-30T17:00", "2026-07-30T18:00"),
                List.of(7.0, 8.0)
        );

        CoordinateForecast result = merger.merge(marine, weather);

        assertThat(result.hourly()).hasSize(2);
        assertThat(result.hourly().get(1).waveHeightMetres()).isNull();
        assertThat(result.hourly().get(1).waveDirectionDegrees()).isNull();
        assertThat(result.hourly().get(1).secondarySwellHeightMetres()).isNull();
        assertThat(result.hourly().get(1).seaSurfaceTemperatureCelsius()).isNull();
    }

    @Test
    void skipsOneMalformedTimestampWhenUsefulHoursRemain() {
        OpenMeteoMarineResponse marine = ForecastTestData.marine(
                List.of("not-a-time", "2026-07-30T17:00"),
                List.of(9.9, 1.4)
        );
        OpenMeteoWeatherResponse weather = ForecastTestData.weather(
                List.of("2026-07-30T17:00", "2026-07-30T18:00"),
                List.of(7.0, 8.0)
        );

        CoordinateForecast result = merger.merge(marine, weather);

        assertThat(result.hourly()).singleElement()
                .extracting(ForecastHourResponse::waveHeightMetres)
                .isEqualTo(1.4);
    }

    @Test
    void rejectsInvalidProviderTimezone() {
        OpenMeteoMarineResponse marine = new OpenMeteoMarineResponse(
                -38.7,
                178.1,
                "Not/A-Timezone",
                null,
                ForecastTestData.marine(
                        List.of("2026-07-30T17:00"),
                        List.of(1.4)
                ).hourly()
        );

        assertThatThrownBy(() -> merger.merge(
                marine,
                ForecastTestData.weather(
                        List.of("2026-07-30T17:00"),
                        List.of(7.0)
                )
        )).isInstanceOf(ForecastDataException.class)
                .hasMessageContaining("invalid timezone");
    }

    @Test
    void rejectsResponsesWithoutSharedTimestamps() {
        assertThatThrownBy(() -> merger.merge(
                ForecastTestData.marine(
                        List.of("2026-07-30T17:00"),
                        List.of(1.4)
                ),
                ForecastTestData.weather(
                        List.of("2026-07-31T17:00"),
                        List.of(7.0)
                )
        )).isInstanceOf(ForecastDataException.class)
                .hasMessageContaining("no shared usable timestamps");
    }

    @Test
    void rejectsMissingHourlyDataAndEmptyTimeArrays() {
        OpenMeteoMarineResponse missingHourly = new OpenMeteoMarineResponse(
                -38.7,
                178.1,
                "Pacific/Auckland",
                43_200,
                null
        );

        assertThatThrownBy(() -> merger.merge(
                missingHourly,
                ForecastTestData.weather(
                        List.of("2026-07-30T17:00"),
                        List.of(7.0)
                )
        )).isInstanceOf(ForecastDataException.class)
                .hasMessageContaining("no hourly forecast");

        assertThatThrownBy(() -> merger.merge(
                ForecastTestData.marine(List.of(), List.of()),
                ForecastTestData.weather(
                        List.of("2026-07-30T17:00"),
                        List.of(7.0)
                )
        )).isInstanceOf(ForecastDataException.class)
                .hasMessageContaining("no forecast timestamps");
    }
}
