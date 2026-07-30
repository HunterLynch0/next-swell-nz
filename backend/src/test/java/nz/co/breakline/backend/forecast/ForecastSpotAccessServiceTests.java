package nz.co.breakline.backend.forecast;

import nz.co.breakline.backend.auth.AppUserRepository;
import nz.co.breakline.backend.spot.SpotType;
import nz.co.breakline.backend.spot.SpotVisibility;
import nz.co.breakline.backend.spot.SurfSpot;
import nz.co.breakline.backend.spot.SurfSpotNotFoundException;
import nz.co.breakline.backend.spot.SurfSpotRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

class ForecastSpotAccessServiceTests {

    private SurfSpotRepository spotRepository;
    private AppUserRepository userRepository;
    private ForecastSpotAccessService service;

    @BeforeEach
    void setUp() {
        spotRepository = mock(SurfSpotRepository.class);
        userRepository = mock(AppUserRepository.class);
        service = new ForecastSpotAccessService(
                spotRepository,
                userRepository
        );
    }

    @Test
    void publicAccessRequiresAKnownPublicSpot() {
        SurfSpot spot = spot(1L, "Wainui Beach");
        when(spotRepository.findByIdAndSpotTypeAndVisibility(
                1L,
                SpotType.KNOWN,
                SpotVisibility.PUBLIC
        )).thenReturn(Optional.of(spot));

        ForecastSpotAccessService.ForecastSpot result =
                service.getPublicSpot(1L);

        assertThat(result.name()).isEqualTo("Wainui Beach");
        assertThat(result.selectedForecastLatitude()).isEqualTo(-38.68);
        assertThat(result.selectedForecastLongitude()).isEqualTo(178.05);
        verify(spotRepository).findByIdAndSpotTypeAndVisibility(
                1L,
                SpotType.KNOWN,
                SpotVisibility.PUBLIC
        );
    }

    @Test
    void completeForecastCoordinatesArePreferred() {
        SurfSpot spot = spot(1L, "Wainui Beach");
        when(spot.getForecastLatitude()).thenReturn(-38.7);
        when(spot.getForecastLongitude()).thenReturn(178.1);
        when(spotRepository.findByIdAndSpotTypeAndVisibility(
                1L,
                SpotType.KNOWN,
                SpotVisibility.PUBLIC
        )).thenReturn(Optional.of(spot));

        ForecastSpotAccessService.ForecastSpot result =
                service.getPublicSpot(1L);

        assertThat(result.selectedForecastLatitude()).isEqualTo(-38.7);
        assertThat(result.selectedForecastLongitude()).isEqualTo(178.1);
    }

    @Test
    void incompleteForecastCoordinatesUseTheCompleteMarkerPair() {
        SurfSpot spot = spot(1L, "Wainui Beach");
        when(spot.getForecastLatitude()).thenReturn(-38.7);
        when(spot.getForecastLongitude()).thenReturn(null);
        when(spotRepository.findByIdAndSpotTypeAndVisibility(
                1L,
                SpotType.KNOWN,
                SpotVisibility.PUBLIC
        )).thenReturn(Optional.of(spot));

        ForecastSpotAccessService.ForecastSpot result =
                service.getPublicSpot(1L);

        assertThat(result.selectedForecastLatitude()).isEqualTo(-38.68);
        assertThat(result.selectedForecastLongitude()).isEqualTo(178.05);
    }

    @Test
    void publicAccessReturnsNotFoundForPrivateOrMissingSpots() {
        when(spotRepository.findByIdAndSpotTypeAndVisibility(
                14L,
                SpotType.KNOWN,
                SpotVisibility.PUBLIC
        )).thenReturn(Optional.empty());

        assertThatThrownBy(() -> service.getPublicSpot(14L))
                .isInstanceOf(SurfSpotNotFoundException.class);
    }

    @Test
    void privateAccessScopesTheLookupToTheAuthenticatedOwner() {
        SurfSpot spot = spot(14L, "Secret Reef");
        when(userRepository.existsById(11L)).thenReturn(true);
        when(spotRepository.findByIdAndCreatedBy_IdAndSpotType(
                14L,
                11L,
                SpotType.USER_CREATED
        )).thenReturn(Optional.of(spot));

        ForecastSpotAccessService.ForecastSpot result =
                service.getOwnedPrivateSpot("11", 14L);

        assertThat(result.name()).isEqualTo("Secret Reef");
        verify(spotRepository).findByIdAndCreatedBy_IdAndSpotType(
                14L,
                11L,
                SpotType.USER_CREATED
        );
    }

    @Test
    void anotherUsersPrivateSpotHasTheSameNotFoundBehaviour() {
        when(userRepository.existsById(22L)).thenReturn(true);
        when(spotRepository.findByIdAndCreatedBy_IdAndSpotType(
                14L,
                22L,
                SpotType.USER_CREATED
        )).thenReturn(Optional.empty());

        assertThatThrownBy(() ->
                service.getOwnedPrivateSpot("22", 14L)
        ).isInstanceOf(SurfSpotNotFoundException.class);
    }

    private static SurfSpot spot(Long id, String name) {
        SurfSpot spot = mock(SurfSpot.class);
        when(spot.getId()).thenReturn(id);
        when(spot.getName()).thenReturn(name);
        when(spot.getLatitude()).thenReturn(-38.68);
        when(spot.getLongitude()).thenReturn(178.05);
        when(spot.getForecastLatitude()).thenReturn(null);
        when(spot.getForecastLongitude()).thenReturn(null);
        return spot;
    }
}
