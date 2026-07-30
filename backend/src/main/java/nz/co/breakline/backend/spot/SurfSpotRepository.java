package nz.co.breakline.backend.spot;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface SurfSpotRepository extends JpaRepository<SurfSpot, Long> {

    List<SurfSpot> findAllBySpotTypeAndVisibilityOrderByNameAsc(
            SpotType spotType,
            SpotVisibility visibility
    );

    Optional<SurfSpot> findByIdAndVisibility(Long id, SpotVisibility visibility);

    Optional<SurfSpot> findByIdAndSpotTypeAndVisibility(
            Long id,
            SpotType spotType,
            SpotVisibility visibility
    );

    List<SurfSpot> findAllByCreatedBy_IdAndSpotTypeOrderByNameAsc(
            Long userId,
            SpotType spotType
    );

    Optional<SurfSpot> findByIdAndCreatedBy_IdAndSpotType(
            Long id,
            Long userId,
            SpotType spotType
    );
}
