package nz.co.breakline.backend.spot;

import nz.co.breakline.backend.auth.AppUser;
import nz.co.breakline.backend.auth.AppUserRepository;
import nz.co.breakline.backend.auth.AuthenticatedUserNotFoundException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.text.Normalizer;
import java.time.OffsetDateTime;
import java.time.ZoneOffset;
import java.util.List;
import java.util.Locale;
import java.util.UUID;

@Service
public class UserSpotService {

    private final SurfSpotRepository spotRepository;
    private final AppUserRepository userRepository;

    public UserSpotService(
            SurfSpotRepository spotRepository,
            AppUserRepository userRepository
    ) {
        this.spotRepository = spotRepository;
        this.userRepository = userRepository;
    }

    @Transactional(readOnly = true)
    public List<UserSpotResponse> getSpots(String subject) {
        Long userId = authenticatedUserId(subject);
        ensureUserExists(userId);

        return spotRepository
                .findAllByCreatedBy_IdAndSpotTypeOrderByNameAsc(
                        userId,
                        SpotType.USER_CREATED
                )
                .stream()
                .map(UserSpotResponse::from)
                .toList();
    }

    @Transactional(readOnly = true)
    public UserSpotResponse getSpot(String subject, Long spotId) {
        return UserSpotResponse.from(findOwnedSpot(authenticatedUserId(subject), spotId));
    }

    @Transactional
    public UserSpotResponse createSpot(
            String subject,
            UserSpotCreateRequest request
    ) {
        AppUser owner = userRepository.findById(authenticatedUserId(subject))
                .orElseThrow(AuthenticatedUserNotFoundException::new);
        OffsetDateTime now = OffsetDateTime.now(ZoneOffset.UTC);
        SurfSpot spot = SurfSpot.privateUserSpot(
                createSlug(request.name()),
                request.name().trim(),
                normalizeRegion(request.region()),
                request.latitude(),
                request.longitude(),
                now,
                owner
        );

        return UserSpotResponse.from(spotRepository.save(spot));
    }

    @Transactional
    public UserSpotResponse updateSpot(
            String subject,
            Long spotId,
            UserSpotUpdateRequest request
    ) {
        SurfSpot spot = findOwnedSpot(authenticatedUserId(subject), spotId);
        spot.updatePrivateDetails(
                request.name() == null ? spot.getName() : request.name().trim(),
                request.region() == null
                        ? spot.getRegion()
                        : normalizeRegion(request.region()),
                request.latitude() == null
                        ? spot.getLatitude()
                        : request.latitude(),
                request.longitude() == null
                        ? spot.getLongitude()
                        : request.longitude(),
                OffsetDateTime.now(ZoneOffset.UTC)
        );

        return UserSpotResponse.from(spotRepository.saveAndFlush(spot));
    }

    @Transactional
    public void deleteSpot(String subject, Long spotId) {
        SurfSpot spot = findOwnedSpot(authenticatedUserId(subject), spotId);
        spotRepository.delete(spot);
    }

    private SurfSpot findOwnedSpot(Long userId, Long spotId) {
        ensureUserExists(userId);
        return spotRepository.findByIdAndCreatedBy_IdAndSpotType(
                        spotId,
                        userId,
                        SpotType.USER_CREATED
                )
                .orElseThrow(() -> new SurfSpotNotFoundException(spotId));
    }

    private void ensureUserExists(Long userId) {
        if (!userRepository.existsById(userId)) {
            throw new AuthenticatedUserNotFoundException();
        }
    }

    private static Long authenticatedUserId(String subject) {
        try {
            return Long.valueOf(subject);
        } catch (NumberFormatException exception) {
            throw new AuthenticatedUserNotFoundException();
        }
    }

    private static String normalizeRegion(String region) {
        return region == null ? "" : region.trim();
    }

    private static String createSlug(String name) {
        String normalizedName = Normalizer.normalize(name, Normalizer.Form.NFD)
                .replaceAll("\\p{M}", "")
                .toLowerCase(Locale.ROOT)
                .replaceAll("[^a-z0-9]+", "-")
                .replaceAll("(^-|-$)", "");
        String prefix = normalizedName.isBlank() ? "private-spot" : normalizedName;
        return prefix.substring(0, Math.min(prefix.length(), 80))
                + "-"
                + UUID.randomUUID().toString().substring(0, 8);
    }
}
