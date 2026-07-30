package nz.co.breakline.backend.auth;

import nz.co.breakline.backend.config.WebConfig;
import nz.co.breakline.backend.favourite.UserFavouriteController;
import nz.co.breakline.backend.favourite.UserFavouriteService;
import nz.co.breakline.backend.health.HealthController;
import nz.co.breakline.backend.spot.SurfSpotController;
import nz.co.breakline.backend.spot.SurfSpotService;
import nz.co.breakline.backend.spot.SpotType;
import nz.co.breakline.backend.spot.SpotVisibility;
import nz.co.breakline.backend.spot.UserSpotController;
import nz.co.breakline.backend.spot.UserSpotResponse;
import nz.co.breakline.backend.spot.UserSpotService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpMethod;
import org.springframework.test.context.TestPropertySource;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import java.util.List;
import java.time.OffsetDateTime;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.argThat;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.hamcrest.Matchers.containsString;
import static org.hamcrest.Matchers.containsStringIgnoringCase;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.jwt;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.options;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(controllers = {
        HealthController.class,
        SurfSpotController.class,
        AuthenticationController.class,
        UserFavouriteController.class,
        UserSpotController.class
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

    @MockitoBean
    private UserSpotService userSpotService;

    @Test
    void existingPublicRoutesDoNotRequireAuthentication() throws Exception {
        when(spotService.getPublicKnownSpots()).thenReturn(List.of());

        mockMvc.perform(get("/api/health"))
                .andExpect(status().isOk());
        mockMvc.perform(get("/api/spots"))
                .andExpect(status().isOk());
        mockMvc.perform(get("/api/spots/1"))
                .andExpect(status().isOk());
        mockMvc.perform(post("/api/auth/register")
                        .contentType("application/json")
                        .content("""
                                {
                                  "email": "surfer@example.com",
                                  "password": "secure-password",
                                  "displayName": "Hunter"
                                }
                                """))
                .andExpect(status().isCreated());
        mockMvc.perform(post("/api/auth/login")
                        .contentType("application/json")
                        .content("""
                                {
                                  "email": "surfer@example.com",
                                  "password": "secure-password"
                                }
                                """))
                .andExpect(status().isOk());
    }

    @Test
    void patchPreflightAllowsTheLocalFrontendAndRequiredHeaders() throws Exception {
        mockMvc.perform(options("/api/users/me/spots/14")
                        .header(HttpHeaders.ORIGIN, "http://localhost:5173")
                        .header(
                                HttpHeaders.ACCESS_CONTROL_REQUEST_METHOD,
                                HttpMethod.PATCH.name()
                        )
                        .header(
                                HttpHeaders.ACCESS_CONTROL_REQUEST_HEADERS,
                                "authorization,content-type"
                        ))
                .andExpect(status().isOk())
                .andExpect(header().string(
                        HttpHeaders.ACCESS_CONTROL_ALLOW_ORIGIN,
                        "http://localhost:5173"
                ))
                .andExpect(header().string(
                        HttpHeaders.ACCESS_CONTROL_ALLOW_METHODS,
                        containsString(HttpMethod.PATCH.name())
                ))
                .andExpect(header().string(
                        HttpHeaders.ACCESS_CONTROL_ALLOW_HEADERS,
                        containsStringIgnoringCase(HttpHeaders.AUTHORIZATION)
                ))
                .andExpect(header().string(
                        HttpHeaders.ACCESS_CONTROL_ALLOW_HEADERS,
                        containsStringIgnoringCase(HttpHeaders.CONTENT_TYPE)
                ));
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

    @Test
    void privateSpotEndpointsRejectAnonymousRequests() throws Exception {
        mockMvc.perform(get("/api/users/me/spots"))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.code").value("UNAUTHENTICATED"));
    }

    @Test
    void privateSpotPatchStillRejectsAnonymousRequests() throws Exception {
        mockMvc.perform(patch("/api/users/me/spots/14")
                        .contentType("application/json")
                        .content("""
                                {
                                  "name": "Renamed Spot"
                                }
                                """))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.code").value("UNAUTHENTICATED"));
    }

    @Test
    void authenticatedUserCanCreateAValidatedPrivateSpot() throws Exception {
        OffsetDateTime timestamp = OffsetDateTime.parse("2026-07-30T00:00:00Z");
        when(userSpotService.createSpot(eq("11"), any())).thenReturn(
                new UserSpotResponse(
                        31L,
                        "secret-reef-a1b2c3d4",
                        "Secret Reef",
                        "",
                        -41.2,
                        172.5,
                        SpotType.USER_CREATED,
                        SpotVisibility.PRIVATE,
                        timestamp,
                        timestamp
                )
        );

        mockMvc.perform(post("/api/users/me/spots")
                        .with(jwt().jwt(token -> token.subject("11")))
                        .contentType("application/json")
                        .content("""
                                {
                                  "name": "Secret Reef",
                                  "region": "",
                                  "latitude": -41.2,
                                  "longitude": 172.5
                                }
                                """))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.id").value(31))
                .andExpect(jsonPath("$.spotType").value("USER_CREATED"))
                .andExpect(jsonPath("$.visibility").value("PRIVATE"))
                .andExpect(jsonPath("$.createdBy").doesNotExist());
        verify(userSpotService).createSpot(eq("11"), any());
    }

    @Test
    void privateSpotCoordinatesAreValidated() throws Exception {
        mockMvc.perform(post("/api/users/me/spots")
                        .with(jwt().jwt(token -> token.subject("11")))
                        .contentType("application/json")
                        .content("""
                                {
                                  "name": "Secret Reef",
                                  "latitude": -95,
                                  "longitude": 190
                                }
                                """))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("VALIDATION_FAILED"))
                .andExpect(jsonPath("$.fields.latitude").exists())
                .andExpect(jsonPath("$.fields.longitude").exists());
    }

    @Test
    void nameOnlyPrivateSpotPatchIsValidAndLeavesOtherFieldsAbsent() throws Exception {
        OffsetDateTime createdAt = OffsetDateTime.parse("2026-01-01T00:00:00Z");
        OffsetDateTime updatedAt = OffsetDateTime.parse("2026-07-30T01:00:00Z");
        when(userSpotService.updateSpot(eq("11"), eq(31L), any())).thenReturn(
                new UserSpotResponse(
                        31L,
                        "secret-reef-a1b2c3d4",
                        "Renamed Spot",
                        "West Coast",
                        -41.2,
                        172.5,
                        SpotType.USER_CREATED,
                        SpotVisibility.PRIVATE,
                        createdAt,
                        updatedAt
                )
        );

        mockMvc.perform(patch("/api/users/me/spots/31")
                        .with(jwt().jwt(token -> token.subject("11")))
                        .contentType("application/json")
                        .content("""
                                {
                                  "name": "Renamed Spot"
                                }
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.name").value("Renamed Spot"))
                .andExpect(jsonPath("$.region").value("West Coast"))
                .andExpect(jsonPath("$.latitude").value(-41.2))
                .andExpect(jsonPath("$.longitude").value(172.5));
        verify(userSpotService).updateSpot(
                eq("11"),
                eq(31L),
                argThat(request ->
                        request.name().equals("Renamed Spot")
                                && request.region() == null
                                && request.latitude() == null
                                && request.longitude() == null
                )
        );
    }

    @Test
    void blankPrivateSpotNamePatchFailsValidation() throws Exception {
        mockMvc.perform(patch("/api/users/me/spots/31")
                        .with(jwt().jwt(token -> token.subject("11")))
                        .contentType("application/json")
                        .content("""
                                {
                                  "name": "   "
                                }
                                """))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("VALIDATION_FAILED"))
                .andExpect(jsonPath("$.fields.name").exists());
        verify(userSpotService, never()).updateSpot(any(), any(), any());
    }

    @Test
    void malformedPrivateSpotRequestUsesTheApiErrorFormat() throws Exception {
        mockMvc.perform(post("/api/users/me/spots")
                        .with(jwt().jwt(token -> token.subject("11")))
                        .contentType("application/json")
                        .content("{"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("MALFORMED_REQUEST"))
                .andExpect(jsonPath("$.message").value("Request body could not be read"));
    }
}
