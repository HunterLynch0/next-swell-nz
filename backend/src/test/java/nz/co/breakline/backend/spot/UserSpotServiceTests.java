package nz.co.breakline.backend.spot;

import nz.co.breakline.backend.auth.AppUser;
import nz.co.breakline.backend.auth.AppUserRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;

import java.time.OffsetDateTime;
import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

class UserSpotServiceTests {

    private SurfSpotRepository spotRepository;
    private AppUserRepository userRepository;
    private UserSpotService service;

    @BeforeEach
    void setUp() {
        spotRepository = mock(SurfSpotRepository.class);
        userRepository = mock(AppUserRepository.class);
        service = new UserSpotService(spotRepository, userRepository);
    }

    @Test
    void listsOnlyTheAuthenticatedUsersPrivateSpots() {
        AppUser owner = mock(AppUser.class);
        SurfSpot privateSpot = privateSpot(31L, owner);
        when(userRepository.existsById(11L)).thenReturn(true);
        when(userRepository.existsById(22L)).thenReturn(true);
        when(spotRepository.findAllByCreatedBy_IdAndSpotTypeOrderByNameAsc(
                11L,
                SpotType.USER_CREATED
        )).thenReturn(List.of(privateSpot));
        when(spotRepository.findAllByCreatedBy_IdAndSpotTypeOrderByNameAsc(
                22L,
                SpotType.USER_CREATED
        )).thenReturn(List.of());

        assertThat(service.getSpots("11"))
                .extracting(UserSpotResponse::name)
                .containsExactly("Secret Reef");
        assertThat(service.getSpots("22")).isEmpty();
    }

    @Test
    void createsAForcedPrivateUserSpotForTheTokenOwner() {
        AppUser owner = mock(AppUser.class);
        when(userRepository.findById(11L)).thenReturn(Optional.of(owner));
        when(spotRepository.save(any(SurfSpot.class)))
                .thenAnswer(invocation -> invocation.getArgument(0));

        UserSpotResponse response = service.createSpot(
                "11",
                new UserSpotCreateRequest(
                        "  Secret Reef  ",
                        null,
                        -41.2,
                        172.5
                )
        );

        ArgumentCaptor<SurfSpot> captor = ArgumentCaptor.forClass(SurfSpot.class);
        verify(spotRepository).save(captor.capture());
        SurfSpot saved = captor.getValue();
        assertThat(saved.getCreatedBy()).isSameAs(owner);
        assertThat(saved.getSpotType()).isEqualTo(SpotType.USER_CREATED);
        assertThat(saved.getVisibility()).isEqualTo(SpotVisibility.PRIVATE);
        assertThat(saved.getName()).isEqualTo("Secret Reef");
        assertThat(saved.getRegion()).isEmpty();
        assertThat(saved.getSubregion()).isNull();
        assertThat(saved.getBreakType()).isNull();
        assertThat(saved.getForecastLatitude()).isNull();
        assertThat(saved.getForecastLongitude()).isNull();
        assertThat(saved.getSlug()).matches("secret-reef-[a-f0-9]{8}");
        assertThat(response.createdAt()).isEqualTo(response.updatedAt());
    }

    @Test
    void anotherUsersSpotIsIndistinguishableFromAMissingSpot() {
        when(userRepository.existsById(22L)).thenReturn(true);
        when(spotRepository.findByIdAndCreatedBy_IdAndSpotType(
                31L,
                22L,
                SpotType.USER_CREATED
        )).thenReturn(Optional.empty());

        assertThatThrownBy(() -> service.getSpot("22", 31L))
                .isInstanceOf(SurfSpotNotFoundException.class)
                .hasMessage("Surf spot 31 was not found");
    }

    @Test
    void fetchesAnOwnedPrivateSpot() {
        AppUser owner = mock(AppUser.class);
        SurfSpot spot = privateSpot(31L, owner);
        when(userRepository.existsById(11L)).thenReturn(true);
        when(spotRepository.findByIdAndCreatedBy_IdAndSpotType(
                31L,
                11L,
                SpotType.USER_CREATED
        )).thenReturn(Optional.of(spot));

        UserSpotResponse response = service.getSpot("11", 31L);

        assertThat(response.id()).isEqualTo(31L);
        assertThat(response.name()).isEqualTo("Secret Reef");
        assertThat(response.visibility()).isEqualTo(SpotVisibility.PRIVATE);
    }

    @Test
    void nameOnlyUpdatePreservesAllUnchangedFields() {
        AppUser owner = mock(AppUser.class);
        SurfSpot spot = privateSpot(31L, owner);
        OffsetDateTime previousUpdatedAt = spot.getUpdatedAt();
        when(userRepository.existsById(11L)).thenReturn(true);
        when(spotRepository.findByIdAndCreatedBy_IdAndSpotType(
                31L,
                11L,
                SpotType.USER_CREATED
        )).thenReturn(Optional.of(spot));
        when(spotRepository.saveAndFlush(spot)).thenReturn(spot);

        UserSpotResponse response = service.updateSpot(
                "11",
                31L,
                new UserSpotUpdateRequest(
                        "Renamed Reef",
                        null,
                        null,
                        null
                )
        );

        assertThat(response.name()).isEqualTo("Renamed Reef");
        assertThat(response.region()).isEmpty();
        assertThat(response.latitude()).isEqualTo(-41.2);
        assertThat(response.longitude()).isEqualTo(172.5);
        assertThat(response.updatedAt()).isAfter(previousUpdatedAt);
        assertThat(response.spotType()).isEqualTo(SpotType.USER_CREATED);
        assertThat(response.visibility()).isEqualTo(SpotVisibility.PRIVATE);
        assertThat(response.createdAt())
                .isEqualTo(OffsetDateTime.parse("2026-01-01T00:00:00Z"));
        verify(spotRepository).saveAndFlush(spot);
    }

    @Test
    void deletesOnlyAnOwnedPrivateSpot() {
        AppUser owner = mock(AppUser.class);
        SurfSpot spot = privateSpot(31L, owner);
        when(userRepository.existsById(11L)).thenReturn(true);
        when(spotRepository.findByIdAndCreatedBy_IdAndSpotType(
                31L,
                11L,
                SpotType.USER_CREATED
        )).thenReturn(Optional.of(spot));

        service.deleteSpot("11", 31L);

        verify(spotRepository).delete(spot);
    }

    @Test
    void cannotDeleteAnotherUsersSpot() {
        when(userRepository.existsById(22L)).thenReturn(true);
        when(spotRepository.findByIdAndCreatedBy_IdAndSpotType(
                31L,
                22L,
                SpotType.USER_CREATED
        )).thenReturn(Optional.empty());

        assertThatThrownBy(() -> service.deleteSpot("22", 31L))
                .isInstanceOf(SurfSpotNotFoundException.class);
        verify(spotRepository, never()).delete(any());
    }

    @Test
    void cannotUpdateAnotherUsersSpot() {
        when(userRepository.existsById(22L)).thenReturn(true);
        when(spotRepository.findByIdAndCreatedBy_IdAndSpotType(
                31L,
                22L,
                SpotType.USER_CREATED
        )).thenReturn(Optional.empty());

        assertThatThrownBy(() -> service.updateSpot(
                "22",
                31L,
                new UserSpotUpdateRequest("Stolen name", null, null, null)
        )).isInstanceOf(SurfSpotNotFoundException.class);
        verify(spotRepository, never()).save(any());
    }

    @Test
    void importedKnownSpotCannotBeUpdatedThroughPrivateSpotService() {
        when(userRepository.existsById(11L)).thenReturn(true);
        when(spotRepository.findByIdAndCreatedBy_IdAndSpotType(
                101L,
                11L,
                SpotType.USER_CREATED
        )).thenReturn(Optional.empty());

        assertThatThrownBy(() -> service.updateSpot(
                "11",
                101L,
                new UserSpotUpdateRequest("Renamed", null, null, null)
        )).isInstanceOf(SurfSpotNotFoundException.class);

        verify(spotRepository, never()).saveAndFlush(any());
        verify(spotRepository, never()).delete(any());
    }

    private static SurfSpot privateSpot(Long id, AppUser owner) {
        OffsetDateTime timestamp = OffsetDateTime.parse("2026-01-01T00:00:00Z");
        return new SurfSpot(
                id,
                "secret-reef-a1b2c3d4",
                "Secret Reef",
                "",
                -41.2,
                172.5,
                SpotType.USER_CREATED,
                SpotVisibility.PRIVATE,
                timestamp,
                timestamp,
                owner
        );
    }
}
