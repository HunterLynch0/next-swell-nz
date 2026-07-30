package nz.co.breakline.backend.spot;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;

import java.util.List;

import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

class SurfSpotControllerTests {

    private SurfSpotService service;
    private MockMvc mockMvc;

    @BeforeEach
    void setUp() {
        service = mock(SurfSpotService.class);
        mockMvc = MockMvcBuilders
                .standaloneSetup(new SurfSpotController(service))
                .setControllerAdvice(new SurfSpotExceptionHandler())
                .build();
    }

    @Test
    void returnsPublicKnownSpots() throws Exception {
        when(service.getPublicKnownSpots()).thenReturn(List.of(manuBay()));

        mockMvc.perform(get("/api/spots"))
                .andExpect(status().isOk())
                .andExpect(content().contentTypeCompatibleWith(MediaType.APPLICATION_JSON))
                .andExpect(jsonPath("$[0].id").value(1))
                .andExpect(jsonPath("$[0].slug").value("manu-bay"))
                .andExpect(jsonPath("$[0].name").value("Manu Bay"))
                .andExpect(jsonPath("$[0].region").value("Waikato"))
                .andExpect(jsonPath("$[0].subregion").value("Raglan"))
                .andExpect(jsonPath("$[0].breakType").value("POINT"))
                .andExpect(jsonPath("$[0].spotType").value("KNOWN"))
                .andExpect(jsonPath("$[0].visibility").value("PUBLIC"))
                .andExpect(jsonPath("$[0].sourceName").doesNotExist())
                .andExpect(jsonPath("$[0].sourceReference").doesNotExist());
    }

    @Test
    void returnsSinglePublicSpot() throws Exception {
        when(service.getPublicSpot(1L)).thenReturn(manuBay());

        mockMvc.perform(get("/api/spots/1"))
                .andExpect(status().isOk())
                .andExpect(content().contentTypeCompatibleWith(MediaType.APPLICATION_JSON))
                .andExpect(jsonPath("$.id").value(1))
                .andExpect(jsonPath("$.longitude").value(174.798));
    }

    @Test
    void missingSpotReturnsConsistentNotFoundResponse() throws Exception {
        when(service.getPublicSpot(99L)).thenThrow(new SurfSpotNotFoundException(99L));

        mockMvc.perform(get("/api/spots/99"))
                .andExpect(status().isNotFound())
                .andExpect(content().contentTypeCompatibleWith(MediaType.APPLICATION_JSON))
                .andExpect(jsonPath("$.code").value("SPOT_NOT_FOUND"))
                .andExpect(jsonPath("$.message").value("Surf spot 99 was not found"));
    }

    private static SurfSpotResponse manuBay() {
        return new SurfSpotResponse(
                1L,
                "manu-bay",
                "Manu Bay",
                "Waikato",
                "Raglan",
                BreakType.POINT,
                -37.825,
                174.798,
                SpotType.KNOWN,
                SpotVisibility.PUBLIC
        );
    }
}
