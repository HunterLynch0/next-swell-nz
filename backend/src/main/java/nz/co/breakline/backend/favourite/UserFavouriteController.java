package nz.co.breakline.backend.favourite;

import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/users/me/favourites")
public class UserFavouriteController {

    private final UserFavouriteService service;

    public UserFavouriteController(UserFavouriteService service) {
        this.service = service;
    }

    @GetMapping
    public List<FavouriteSpotResponse> getFavourites(
            @AuthenticationPrincipal Jwt jwt
    ) {
        return service.getFavourites(jwt.getSubject());
    }

    @PostMapping("/{spotId}")
    public FavouriteSpotResponse addFavourite(
            @AuthenticationPrincipal Jwt jwt,
            @PathVariable Long spotId
    ) {
        return service.addFavourite(jwt.getSubject(), spotId);
    }

    @DeleteMapping("/{spotId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void removeFavourite(
            @AuthenticationPrincipal Jwt jwt,
            @PathVariable Long spotId
    ) {
        service.removeFavourite(jwt.getSubject(), spotId);
    }
}
