package nz.co.breakline.backend.spot;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/spots")
public class SurfSpotController {

    private final SurfSpotService service;

    public SurfSpotController(SurfSpotService service) {
        this.service = service;
    }

    @GetMapping
    public List<SurfSpotResponse> getSpots() {
        return service.getPublicKnownSpots();
    }

    @GetMapping("/{id}")
    public SurfSpotResponse getSpot(@PathVariable Long id) {
        return service.getPublicSpot(id);
    }
}
