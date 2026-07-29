package nz.co.breakline.backend.favourite;

import nz.co.breakline.backend.auth.AuthenticatedUserNotFoundException;
import nz.co.breakline.backend.auth.AppUserRepository;
import nz.co.breakline.backend.spot.SpotVisibility;
import nz.co.breakline.backend.spot.SurfSpot;
import nz.co.breakline.backend.spot.SurfSpotNotFoundException;
import nz.co.breakline.backend.spot.SurfSpotRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class UserFavouriteService {

    private final AppUserRepository userRepository;
    private final SurfSpotRepository spotRepository;
    private final UserFavouriteRepository favouriteRepository;

    public UserFavouriteService(
            AppUserRepository userRepository,
            SurfSpotRepository spotRepository,
            UserFavouriteRepository favouriteRepository
    ) {
        this.userRepository = userRepository;
        this.spotRepository = spotRepository;
        this.favouriteRepository = favouriteRepository;
    }

    @Transactional(readOnly = true)
    public List<FavouriteSpotResponse> getFavourites(String subject) {
        Long userId = authenticatedUserId(subject);
        ensureUserExists(userId);

        return favouriteRepository.findAllByUser_IdOrderBySurfSpot_NameAsc(userId)
                .stream()
                .map(UserFavourite::getSurfSpot)
                .filter(spot -> spot.getVisibility() == SpotVisibility.PUBLIC)
                .map(FavouriteSpotResponse::from)
                .toList();
    }

    @Transactional
    public FavouriteSpotResponse addFavourite(String subject, Long spotId) {
        Long userId = authenticatedUserId(subject);
        ensureUserExists(userId);
        SurfSpot spot = findPublicSpot(spotId);

        favouriteRepository.insertFavourite(userId, spotId);
        return FavouriteSpotResponse.from(spot);
    }

    @Transactional
    public void removeFavourite(String subject, Long spotId) {
        Long userId = authenticatedUserId(subject);
        ensureUserExists(userId);
        findPublicSpot(spotId);
        favouriteRepository.deleteFavourite(userId, spotId);
    }

    private void ensureUserExists(Long userId) {
        if (!userRepository.existsById(userId)) {
            throw new AuthenticatedUserNotFoundException();
        }
    }

    private SurfSpot findPublicSpot(Long spotId) {
        return spotRepository.findByIdAndVisibility(spotId, SpotVisibility.PUBLIC)
                .orElseThrow(() -> new SurfSpotNotFoundException(spotId));
    }

    private static Long authenticatedUserId(String subject) {
        try {
            return Long.valueOf(subject);
        } catch (NumberFormatException exception) {
            throw new AuthenticatedUserNotFoundException();
        }
    }
}
