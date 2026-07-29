package nz.co.breakline.backend.auth;

import nz.co.breakline.backend.config.WebConfig;
import nz.co.breakline.backend.favourite.UserFavouriteController;
import nz.co.breakline.backend.favourite.UserFavouriteService;
import nz.co.breakline.backend.health.HealthController;
import nz.co.breakline.backend.spot.SurfSpotController;
import nz.co.breakline.backend.spot.SurfSpotService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.test.context.TestPropertySource;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import java.util.List;

import static org.mockito.Mockito.when;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.jwt;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(controllers = {
        HealthController.class,
        SurfSpotController.class,
        AuthenticationController.class,
        UserFavouriteController.class
})
@Import({
        SecurityConfiguration.class,
        JwtConfiguration.class,
        WebConfig.class
})
@TestPropertySource(properties = "security.jwt.secret=test-secret-that-is-at-least-32-bytes-long")
class ApiSecurityTests {

    @Autowired
    private MockMvc mockMvc;

    @MockitoBean
    private SurfSpotService spotService;

    @MockitoBean
    private AuthenticationService authenticationService;

    @MockitoBean
    private UserFavouriteService favouriteService;

    @Test
    void publicHealthAndSpotBrowsingDoNotRequireAuthentication() throws Exception {
        when(spotService.getPublicKnownSpots()).thenReturn(List.of());

        mockMvc.perform(get("/api/health"))
                .andExpect(status().isOk());
        mockMvc.perform(get("/api/spots"))
                .andExpect(status().isOk());
    }

    @Test
    void authenticatedMeReturnsCurrentUser() throws Exception {
        when(authenticationService.getAuthenticatedUser("11"))
                .thenReturn(new AuthenticatedUserResponse(
                        11L,
                        "surfer@example.com",
                        "Hunter"
                ));

        mockMvc.perform(get("/api/auth/me").with(jwt().jwt(token ->
                        token.subject("11").claim("email", "surfer@example.com")
                )))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(11))
                .andExpect(jsonPath("$.displayName").value("Hunter"));
    }

    @Test
    void unauthenticatedMeReturnsJsonUnauthorized() throws Exception {
        mockMvc.perform(get("/api/auth/me"))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.code").value("UNAUTHENTICATED"));
    }

    @Test
    void favouriteEndpointsRejectAnonymousRequests() throws Exception {
        mockMvc.perform(get("/api/users/me/favourites"))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.code").value("UNAUTHENTICATED"));
    }
}
