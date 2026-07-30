package nz.co.breakline.backend.forecast;

import nz.co.breakline.backend.auth.AppUserRepository;
import nz.co.breakline.backend.auth.AuthenticatedUserNotFoundException;
import nz.co.breakline.backend.spot.SpotType;
import nz.co.breakline.backend.spot.SpotVisibility;
import nz.co.breakline.backend.spot.SurfSpot;
import nz.co.breakline.backend.spot.SurfSpotNotFoundException;
import nz.co.breakline.backend.spot.SurfSpotRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
class ForecastSpotAccessService {

    private final SurfSpotRepository spotRepository;
    private final AppUserRepository userRepository;

    ForecastSpotAccessService(
            SurfSpotRepository spotRepository,
            AppUserRepository userRepository
    ) {
        this.spotRepository = spotRepository;
        this.userRepository = userRepository;
    }

    @Transactional(readOnly = true)
    public ForecastSpot getPublicSpot(Long spotId) {
        return spotRepository.findByIdAndSpotTypeAndVisibility(
                        spotId,
                        SpotType.KNOWN,
                        SpotVisibility.PUBLIC
                )
                .map(ForecastSpot::from)
                .orElseThrow(() -> new SurfSpotNotFoundException(spotId));
    }

    @Transactional(readOnly = true)
    public ForecastSpot getOwnedPrivateSpot(String subject, Long spotId) {
        Long userId = authenticatedUserId(subject);
        if (!userRepository.existsById(userId)) {
            throw new AuthenticatedUserNotFoundException();
        }

        return spotRepository.findByIdAndCreatedBy_IdAndSpotType(
                        spotId,
                        userId,
                        SpotType.USER_CREATED
                )
                .map(ForecastSpot::from)
                .orElseThrow(() -> new SurfSpotNotFoundException(spotId));
    }

    private static Long authenticatedUserId(String subject) {
        try {
            return Long.valueOf(subject);
        } catch (NumberFormatException exception) {
            throw new AuthenticatedUserNotFoundException();
        }
    }

    record ForecastSpot(
            Long id,
            String name,
            Double latitude,
            Double longitude,
            Double forecastLatitude,
            Double forecastLongitude
    ) {
        double selectedForecastLatitude() {
            return hasForecastCoordinates() ? forecastLatitude : latitude;
        }

        double selectedForecastLongitude() {
            return hasForecastCoordinates() ? forecastLongitude : longitude;
        }

        private boolean hasForecastCoordinates() {
            return forecastLatitude != null && forecastLongitude != null;
        }

        private static ForecastSpot from(SurfSpot spot) {
            return new ForecastSpot(
                    spot.getId(),
                    spot.getName(),
                    spot.getLatitude(),
                    spot.getLongitude(),
                    spot.getForecastLatitude(),
                    spot.getForecastLongitude()
            );
        }
    }
}
