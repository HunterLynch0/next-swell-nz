package nz.co.breakline.backend.forecast;

import nz.co.breakline.backend.spot.SurfSpotNotFoundException;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

class SurfForecastServiceTests {

    private ForecastSpotAccessService accessService;
    private CoordinateForecastService coordinateService;
    private SurfForecastService service;

    @BeforeEach
    void setUp() {
        accessService = mock(ForecastSpotAccessService.class);
        coordinateService = mock(CoordinateForecastService.class);
        service = new SurfForecastService(
                accessService,
                coordinateService,
                new ForecastCoordinateKey()
        );
    }

    @Test
    void buildsThePublicResponseFromCurrentSpotMetadata() {
        when(accessService.getPublicSpot(1L)).thenReturn(
                new ForecastSpotAccessService.ForecastSpot(
                        1L,
                        "Wainui Beach",
                        -38.6804,
                        178.0504,
                        null,
                        null
                )
        );
        when(coordinateService.getForecast(-38.68, 178.05))
                .thenReturn(ForecastTestData.coordinateForecast());

        SurfForecastResponse response = service.getPublicForecast(1L);

        assertThat(response.spotId()).isEqualTo(1L);
        assertThat(response.spotName()).isEqualTo("Wainui Beach");
        assertThat(response.requestedLocation())
                .isEqualTo(new ForecastLocationResponse(
                        -38.6804,
                        178.0504
                ));
        verify(coordinateService).getForecast(-38.68, 178.05);
    }

    @Test
    void usesTheCompleteForecastCoordinatePairForProviderAndCacheLookup() {
        when(accessService.getPublicSpot(1L)).thenReturn(
                new ForecastSpotAccessService.ForecastSpot(
                        1L,
                        "Wainui Beach",
                        -38.6804,
                        178.0504,
                        -38.705,
                        178.105
                )
        );
        when(coordinateService.getForecast(-38.705, 178.105))
                .thenReturn(ForecastTestData.coordinateForecast());

        SurfForecastResponse response = service.getPublicForecast(1L);

        verify(coordinateService).getForecast(-38.705, 178.105);
        assertThat(response.requestedLocation())
                .isEqualTo(new ForecastLocationResponse(
                        -38.6804,
                        178.0504
                ));
    }

    @Test
    void performsSpotAccessBeforeTouchingTheCoordinateCache() {
        when(accessService.getOwnedPrivateSpot("22", 14L))
                .thenThrow(new SurfSpotNotFoundException(14L));

        assertThatThrownBy(() -> service.getPrivateForecast("22", 14L))
                .isInstanceOf(SurfSpotNotFoundException.class);
        verify(coordinateService, never()).getForecast(
                org.mockito.ArgumentMatchers.anyDouble(),
                org.mockito.ArgumentMatchers.anyDouble()
        );
    }

    @Test
    void privateResponseUsesOwnedSpotMetadataWithSharedCoordinateData() {
        when(accessService.getOwnedPrivateSpot("11", 14L)).thenReturn(
                new ForecastSpotAccessService.ForecastSpot(
                        14L,
                        "Secret Reef",
                        -38.6804,
                        178.0504,
                        null,
                        null
                )
        );
        when(coordinateService.getForecast(-38.68, 178.05))
                .thenReturn(ForecastTestData.coordinateForecast());

        SurfForecastResponse response =
                service.getPrivateForecast("11", 14L);

        assertThat(response.spotName()).isEqualTo("Secret Reef");
        assertThat(response).hasNoNullFieldsOrProperties();
    }
}
