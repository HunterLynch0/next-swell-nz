package nz.co.breakline.backend.spot;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@Transactional(readOnly = true)
public class SurfSpotService {

    private final SurfSpotRepository repository;

    public SurfSpotService(SurfSpotRepository repository) {
        this.repository = repository;
    }

    public List<SurfSpotResponse> getPublicKnownSpots() {
        return repository.findAllBySpotTypeAndVisibilityOrderByNameAsc(
                        SpotType.KNOWN,
                        SpotVisibility.PUBLIC
                ).stream()
                .map(SurfSpotService::toResponse)
                .toList();
    }

    public SurfSpotResponse getPublicSpot(Long id) {
        return repository.findByIdAndSpotTypeAndVisibility(
                        id,
                        SpotType.KNOWN,
                        SpotVisibility.PUBLIC
                )
                .map(SurfSpotService::toResponse)
                .orElseThrow(() -> new SurfSpotNotFoundException(id));
    }

    private static SurfSpotResponse toResponse(SurfSpot spot) {
        return new SurfSpotResponse(
                spot.getId(),
                spot.getSlug(),
                spot.getName(),
                spot.getRegion(),
                spot.getSubregion(),
                spot.getBreakType(),
                spot.getLatitude(),
                spot.getLongitude(),
                spot.getSpotType(),
                spot.getVisibility()
        );
    }
}
