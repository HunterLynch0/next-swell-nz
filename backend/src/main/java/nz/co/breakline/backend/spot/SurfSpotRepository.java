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
}
