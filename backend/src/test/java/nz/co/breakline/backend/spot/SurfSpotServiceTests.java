package nz.co.breakline.backend.spot;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import java.time.OffsetDateTime;
import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

class SurfSpotServiceTests {

    private SurfSpotRepository repository;
    private SurfSpotService service;

    @BeforeEach
    void setUp() {
        repository = mock(SurfSpotRepository.class);
        service = new SurfSpotService(repository);
    }

    @Test
    void returnsMappedPublicKnownSpotsInRepositoryOrder() {
        SurfSpot manuBay = spot(1L, "manu-bay", "Manu Bay", SpotVisibility.PUBLIC);
        SurfSpot piha = spot(2L, "piha", "Piha", SpotVisibility.PUBLIC);
        when(repository.findAllBySpotTypeAndVisibilityOrderByNameAsc(
                SpotType.KNOWN,
                SpotVisibility.PUBLIC
        )).thenReturn(List.of(manuBay, piha));

        List<SurfSpotResponse> result = service.getPublicKnownSpots();

        assertThat(result).extracting(SurfSpotResponse::name)
                .containsExactly("Manu Bay", "Piha");
        assertThat(result.getFirst()).isEqualTo(new SurfSpotResponse(
                1L,
                "manu-bay",
                "Manu Bay",
                "Waikato",
                null,
                null,
                -37.825,
                174.798,
                SpotType.KNOWN,
                SpotVisibility.PUBLIC
        ));
        verify(repository).findAllBySpotTypeAndVisibilityOrderByNameAsc(
                SpotType.KNOWN,
                SpotVisibility.PUBLIC
        );
    }

    @Test
    void mapsKnownSpotMetadataWithoutExposingInternalSourceFields() {
        SurfSpot spot = mock(SurfSpot.class);
        when(spot.getId()).thenReturn(101L);
        when(spot.getSlug()).thenReturn("anaura-bay");
        when(spot.getName()).thenReturn("Anaura Bay");
        when(spot.getRegion()).thenReturn("Gisborne");
        when(spot.getSubregion()).thenReturn("East Coast");
        when(spot.getBreakType()).thenReturn(BreakType.BEACH);
        when(spot.getLatitude()).thenReturn(-38.243);
        when(spot.getLongitude()).thenReturn(178.317);
        when(spot.getSpotType()).thenReturn(SpotType.KNOWN);
        when(spot.getVisibility()).thenReturn(SpotVisibility.PUBLIC);
        when(repository.findByIdAndSpotTypeAndVisibility(
                101L,
                SpotType.KNOWN,
                SpotVisibility.PUBLIC
        )).thenReturn(Optional.of(spot));

        SurfSpotResponse result = service.getPublicSpot(101L);

        assertThat(result.region()).isEqualTo("Gisborne");
        assertThat(result.subregion()).isEqualTo("East Coast");
        assertThat(result.breakType()).isEqualTo(BreakType.BEACH);
        assertThat(SurfSpotResponse.class.getRecordComponents())
                .extracting(component -> component.getName())
                .doesNotContain("sourceName", "sourceReference");
    }

    @Test
    void returnsSinglePublicSpot() {
        SurfSpot piha = spot(2L, "piha", "Piha", SpotVisibility.PUBLIC);
        when(repository.findByIdAndSpotTypeAndVisibility(
                2L,
                SpotType.KNOWN,
                SpotVisibility.PUBLIC
        ))
                .thenReturn(Optional.of(piha));

        SurfSpotResponse result = service.getPublicSpot(2L);

        assertThat(result.id()).isEqualTo(2L);
        assertThat(result.slug()).isEqualTo("piha");
        assertThat(result.visibility()).isEqualTo(SpotVisibility.PUBLIC);
    }

    @Test
    void privateOrMissingSpotProducesNotFoundBehaviour() {
        when(repository.findByIdAndSpotTypeAndVisibility(
                99L,
                SpotType.KNOWN,
                SpotVisibility.PUBLIC
        ))
                .thenReturn(Optional.empty());

        assertThatThrownBy(() -> service.getPublicSpot(99L))
                .isInstanceOf(SurfSpotNotFoundException.class)
                .hasMessage("Surf spot 99 was not found");
        verify(repository).findByIdAndSpotTypeAndVisibility(
                99L,
                SpotType.KNOWN,
                SpotVisibility.PUBLIC
        );
    }

    private static SurfSpot spot(
            Long id,
            String slug,
            String name,
            SpotVisibility visibility
    ) {
        return new SurfSpot(
                id,
                slug,
                name,
                "Waikato",
                -37.825,
                174.798,
                SpotType.KNOWN,
                visibility,
                OffsetDateTime.parse("2026-01-01T00:00:00Z")
        );
    }
}
