package nz.co.breakline.backend.favourite;

import nz.co.breakline.backend.auth.AppUserRepository;
import nz.co.breakline.backend.spot.SpotType;
import nz.co.breakline.backend.spot.SpotVisibility;
import nz.co.breakline.backend.spot.SurfSpot;
import nz.co.breakline.backend.spot.SurfSpotNotFoundException;
import nz.co.breakline.backend.spot.SurfSpotRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

class UserFavouriteServiceTests {

    private AppUserRepository userRepository;
    private SurfSpotRepository spotRepository;
    private UserFavouriteRepository favouriteRepository;
    private UserFavouriteService service;

    @BeforeEach
    void setUp() {
        userRepository = mock(AppUserRepository.class);
        spotRepository = mock(SurfSpotRepository.class);
        favouriteRepository = mock(UserFavouriteRepository.class);
        service = new UserFavouriteService(
                userRepository,
                spotRepository,
                favouriteRepository
        );
    }

    @Test
    void listsOnlyTheAuthenticatedUsersFavouritesInRepositoryOrder() {
        UserFavourite pihaFavourite = favourite(spot(3L, "piha", "Piha"));
        when(userRepository.existsById(11L)).thenReturn(true);
        when(userRepository.existsById(22L)).thenReturn(true);
        when(favouriteRepository.findAllByUser_IdOrderBySurfSpot_NameAsc(11L))
                .thenReturn(List.of(pihaFavourite));
        when(favouriteRepository.findAllByUser_IdOrderBySurfSpot_NameAsc(22L))
                .thenReturn(List.of());

        assertThat(service.getFavourites("11"))
                .extracting(FavouriteSpotResponse::name)
                .containsExactly("Piha");
        assertThat(service.getFavourites("22")).isEmpty();

        verify(favouriteRepository)
                .findAllByUser_IdOrderBySurfSpot_NameAsc(11L);
        verify(favouriteRepository)
                .findAllByUser_IdOrderBySurfSpot_NameAsc(22L);
    }

    @Test
    void addsFavouriteForAuthenticatedUser() {
        SurfSpot piha = spot(3L, "piha", "Piha");
        when(userRepository.existsById(11L)).thenReturn(true);
        when(spotRepository.findByIdAndVisibility(3L, SpotVisibility.PUBLIC))
                .thenReturn(Optional.of(piha));

        FavouriteSpotResponse response = service.addFavourite("11", 3L);

        verify(favouriteRepository).insertFavourite(11L, 3L);
        assertThat(response.id()).isEqualTo(3L);
    }

    @Test
    void duplicateAddUsesConflictSafeInsert() {
        SurfSpot piha = spot(3L, "piha", "Piha");
        when(userRepository.existsById(11L)).thenReturn(true);
        when(spotRepository.findByIdAndVisibility(3L, SpotVisibility.PUBLIC))
                .thenReturn(Optional.of(piha));

        service.addFavourite("11", 3L);
        service.addFavourite("11", 3L);

        verify(favouriteRepository, times(2)).insertFavourite(11L, 3L);
    }

    @Test
    void removesFavouriteIdempotently() {
        SurfSpot piha = spot(3L, "piha", "Piha");
        when(userRepository.existsById(11L)).thenReturn(true);
        when(spotRepository.findByIdAndVisibility(3L, SpotVisibility.PUBLIC))
                .thenReturn(Optional.of(piha));

        service.removeFavourite("11", 3L);
        service.removeFavourite("11", 3L);

        verify(favouriteRepository, times(2)).deleteFavourite(11L, 3L);
    }

    @Test
    void missingOrUnavailableSpotReturnsNotFound() {
        when(userRepository.existsById(11L)).thenReturn(true);
        when(spotRepository.findByIdAndVisibility(99L, SpotVisibility.PUBLIC))
                .thenReturn(Optional.empty());

        assertThatThrownBy(() -> service.addFavourite("11", 99L))
                .isInstanceOf(SurfSpotNotFoundException.class);
        assertThatThrownBy(() -> service.removeFavourite("11", 99L))
                .isInstanceOf(SurfSpotNotFoundException.class);
    }

    private static UserFavourite favourite(SurfSpot spot) {
        UserFavourite favourite = mock(UserFavourite.class);
        when(favourite.getSurfSpot()).thenReturn(spot);
        return favourite;
    }

    private static SurfSpot spot(Long id, String slug, String name) {
        SurfSpot spot = mock(SurfSpot.class);
        when(spot.getId()).thenReturn(id);
        when(spot.getSlug()).thenReturn(slug);
        when(spot.getName()).thenReturn(name);
        when(spot.getRegion()).thenReturn("Auckland");
        when(spot.getLatitude()).thenReturn(-36.955);
        when(spot.getLongitude()).thenReturn(174.469);
        when(spot.getSpotType()).thenReturn(SpotType.KNOWN);
        when(spot.getVisibility()).thenReturn(SpotVisibility.PUBLIC);
        return spot;
    }
}
