package nz.co.breakline.backend.spot;

import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/users/me/spots")
public class UserSpotController {

    private final UserSpotService service;

    public UserSpotController(UserSpotService service) {
        this.service = service;
    }

    @GetMapping
    public List<UserSpotResponse> getSpots(@AuthenticationPrincipal Jwt jwt) {
        return service.getSpots(jwt.getSubject());
    }

    @GetMapping("/{spotId}")
    public UserSpotResponse getSpot(
            @AuthenticationPrincipal Jwt jwt,
            @PathVariable Long spotId
    ) {
        return service.getSpot(jwt.getSubject(), spotId);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public UserSpotResponse createSpot(
            @AuthenticationPrincipal Jwt jwt,
            @Valid @RequestBody UserSpotCreateRequest request
    ) {
        return service.createSpot(jwt.getSubject(), request);
    }

    @PatchMapping("/{spotId}")
    public UserSpotResponse updateSpot(
            @AuthenticationPrincipal Jwt jwt,
            @PathVariable Long spotId,
            @Valid @RequestBody UserSpotUpdateRequest request
    ) {
        return service.updateSpot(jwt.getSubject(), spotId, request);
    }

    @DeleteMapping("/{spotId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteSpot(
            @AuthenticationPrincipal Jwt jwt,
            @PathVariable Long spotId
    ) {
        service.deleteSpot(jwt.getSubject(), spotId);
    }
}
