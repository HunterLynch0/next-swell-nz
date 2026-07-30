package nz.co.breakline.backend.forecast;

import nz.co.breakline.backend.auth.JwtConfiguration;
import nz.co.breakline.backend.auth.SecurityConfiguration;
import nz.co.breakline.backend.config.WebConfig;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.test.context.TestPropertySource;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.jwt;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(controllers = ForecastController.class)
@Import({
        SecurityConfiguration.class,
        JwtConfiguration.class,
        WebConfig.class,
        ForecastExceptionHandler.class
})
@TestPropertySource(properties =
        "security.jwt.secret=test-secret-that-is-at-least-32-bytes-long")
class ForecastSecurityTests {

    @Autowired
    private MockMvc mockMvc;

    @MockitoBean
    private SurfForecastService service;

    @Test
    void publicForecastDoesNotRequireAuthentication() throws Exception {
        when(service.getPublicForecast(1L))
                .thenReturn(ForecastTestData.response(1L, "Wainui Beach"));

        mockMvc.perform(get("/api/spots/1/forecast"))
                .andExpect(status().isOk());
    }

    @Test
    void anonymousPrivateForecastIsRejected() throws Exception {
        mockMvc.perform(get("/api/users/me/spots/14/forecast"))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.code").value("UNAUTHENTICATED"));
    }

    @Test
    void authenticatedPrivateForecastUsesTheJwtSubject() throws Exception {
        when(service.getPrivateForecast("11", 14L))
                .thenReturn(ForecastTestData.response(14L, "Secret Reef"));

        mockMvc.perform(get("/api/users/me/spots/14/forecast")
                        .with(jwt().jwt(token -> token.subject("11"))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.spotName").value("Secret Reef"));
        verify(service).getPrivateForecast("11", 14L);
    }
}
