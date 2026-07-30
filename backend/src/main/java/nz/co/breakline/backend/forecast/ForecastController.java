package nz.co.breakline.backend.forecast;

import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RestController;

@RestController
public class ForecastController {

    private final SurfForecastService service;

    ForecastController(SurfForecastService service) {
        this.service = service;
    }

    @GetMapping("/api/spots/{spotId}/forecast")
    public SurfForecastResponse getPublicForecast(@PathVariable Long spotId) {
        return service.getPublicForecast(spotId);
    }

    @GetMapping("/api/users/me/spots/{spotId}/forecast")
    public SurfForecastResponse getPrivateForecast(
            @AuthenticationPrincipal Jwt jwt,
            @PathVariable Long spotId
    ) {
        return service.getPrivateForecast(jwt.getSubject(), spotId);
    }
}
