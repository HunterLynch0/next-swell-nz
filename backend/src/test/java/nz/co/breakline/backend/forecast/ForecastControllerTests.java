package nz.co.breakline.backend.forecast;

import nz.co.breakline.backend.spot.SurfSpotNotFoundException;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;

import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

class ForecastControllerTests {

    private SurfForecastService service;
    private MockMvc mockMvc;

    @BeforeEach
    void setUp() {
        service = mock(SurfForecastService.class);
        mockMvc = MockMvcBuilders
                .standaloneSetup(new ForecastController(service))
                .setControllerAdvice(new ForecastExceptionHandler())
                .build();
    }

    @Test
    void returnsANormalizedPublicForecastWithExplicitOffsets() throws Exception {
        when(service.getPublicForecast(1L))
                .thenReturn(ForecastTestData.response(1L, "Wainui Beach"));

        mockMvc.perform(get("/api/spots/1/forecast"))
                .andExpect(status().isOk())
                .andExpect(content().contentTypeCompatibleWith(
                        MediaType.APPLICATION_JSON
                ))
                .andExpect(jsonPath("$.spotId").value(1))
                .andExpect(jsonPath("$.spotName").value("Wainui Beach"))
                .andExpect(jsonPath("$.requestedLocation.latitude")
                        .value(-38.68))
                .andExpect(jsonPath("$.marineGridLocation.longitude")
                        .value(178.1))
                .andExpect(jsonPath("$.weatherGridLocation.longitude")
                        .value(178.038))
                .andExpect(jsonPath("$.timezone").value("Pacific/Auckland"))
                .andExpect(jsonPath("$.retrievedAt")
                        .value("2026-07-30T16:30:00+12:00"))
                .andExpect(jsonPath("$.hourly[0].time")
                        .value("2026-07-30T17:00:00+12:00"))
                .andExpect(jsonPath("$.hourly[0].windSpeedKnots").value(7.0));
    }

    @Test
    void missingOrPrivatePublicSpotReturnsNotFound() throws Exception {
        when(service.getPublicForecast(14L))
                .thenThrow(new SurfSpotNotFoundException(14L));

        mockMvc.perform(get("/api/spots/14/forecast"))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.code").value("SPOT_NOT_FOUND"));
    }

    @Test
    void invalidProviderDataReturnsASafeBadGatewayError() throws Exception {
        when(service.getPublicForecast(1L))
                .thenThrow(new ForecastDataException(
                        "private coordinates and raw provider details"
                ));

        mockMvc.perform(get("/api/spots/1/forecast"))
                .andExpect(status().isBadGateway())
                .andExpect(jsonPath("$.code").value("FORECAST_DATA_INVALID"))
                .andExpect(jsonPath("$.message")
                        .value("Forecast data could not be processed"));
    }
}
