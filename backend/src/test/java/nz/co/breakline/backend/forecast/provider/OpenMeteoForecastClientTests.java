package nz.co.breakline.backend.forecast.provider;

import nz.co.breakline.backend.forecast.ForecastConfigurationProperties;
import nz.co.breakline.backend.forecast.ForecastProviderException;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.test.web.client.MockRestServiceServer;
import org.springframework.web.client.RestClient;
import org.springframework.web.util.UriComponentsBuilder;

import java.net.SocketTimeoutException;
import java.net.URI;
import java.time.Duration;
import java.time.ZoneId;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.springframework.test.web.client.ExpectedCount.once;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.method;
import static org.springframework.test.web.client.response.MockRestResponseCreators.withException;
import static org.springframework.test.web.client.response.MockRestResponseCreators.withStatus;
import static org.springframework.test.web.client.response.MockRestResponseCreators.withSuccess;

class OpenMeteoForecastClientTests {

    private static final String VALID_MARINE_RESPONSE = """
            {
              "latitude": -38.7,
              "longitude": 178.1,
              "timezone": "Pacific/Auckland",
              "utc_offset_seconds": 43200,
              "hourly": {
                "time": ["2026-07-30T17:00"],
                "wave_height": [1.4]
              }
            }
            """;

    private static final String VALID_WEATHER_RESPONSE = """
            {
              "latitude": -38.699,
              "longitude": 178.038,
              "timezone": "Pacific/Auckland",
              "utc_offset_seconds": 43200,
              "hourly": {
                "time": ["2026-07-30T17:00"],
                "wind_speed_10m": [7.0]
              }
            }
            """;

    @Test
    void marineRequestUsesTheExactVariablesAndRequiredOptions() {
        ForecastConfigurationProperties properties = properties();
        RestClient.Builder builder = RestClient.builder()
                .baseUrl(properties.marineBaseUrl().toString());
        MockRestServiceServer server = MockRestServiceServer.bindTo(builder).build();
        OpenMeteoMarineForecastClient client =
                new OpenMeteoMarineForecastClient(builder.build(), properties);
        server.expect(once(), request -> {
                    var query = UriComponentsBuilder
                            .fromUri(request.getURI())
                            .build()
                            .getQueryParams();
                    assertThat(request.getURI().getPath()).isEqualTo("/v1/marine");
                    assertThat(query.getFirst("latitude")).isEqualTo("-38.68");
                    assertThat(query.getFirst("longitude")).isEqualTo("178.05");
                    assertThat(query.getFirst("timezone"))
                            .isEqualTo("Pacific/Auckland");
                    assertThat(query.getFirst("forecast_days")).isEqualTo("7");
                    assertThat(query.getFirst("cell_selection")).isEqualTo("sea");
                    assertThat(query.getFirst("hourly")).isEqualTo(String.join(
                            ",",
                            OpenMeteoMarineForecastClient.HOURLY_VARIABLES
                    ));
                    assertThat(query.getFirst("hourly"))
                            .contains("secondary_swell_wave_direction")
                            .doesNotContain("secondary_swell_direction");
                })
                .andExpect(method(HttpMethod.GET))
                .andRespond(withSuccess(
                        VALID_MARINE_RESPONSE,
                        MediaType.APPLICATION_JSON
                ));

        OpenMeteoMarineResponse response =
                client.getForecast(-38.68, 178.05);

        assertThat(response.latitude()).isEqualTo(-38.7);
        server.verify();
    }

    @Test
    void weatherRequestUsesKnotsNearestCellAndRequiredOptions() {
        ForecastConfigurationProperties properties = properties();
        RestClient.Builder builder = RestClient.builder()
                .baseUrl(properties.weatherBaseUrl().toString());
        MockRestServiceServer server = MockRestServiceServer.bindTo(builder).build();
        OpenMeteoWeatherForecastClient client =
                new OpenMeteoWeatherForecastClient(builder.build(), properties);
        server.expect(once(), request -> {
                    var query = UriComponentsBuilder
                            .fromUri(request.getURI())
                            .build()
                            .getQueryParams();
                    assertThat(request.getURI().getPath()).isEqualTo("/v1/forecast");
                    assertThat(query.getFirst("timezone"))
                            .isEqualTo("Pacific/Auckland");
                    assertThat(query.getFirst("forecast_days")).isEqualTo("7");
                    assertThat(query.getFirst("wind_speed_unit")).isEqualTo("kn");
                    assertThat(query.getFirst("cell_selection"))
                            .isEqualTo("nearest");
                    assertThat(query.getFirst("hourly")).isEqualTo(String.join(
                            ",",
                            OpenMeteoWeatherForecastClient.HOURLY_VARIABLES
                    ));
                })
                .andExpect(method(HttpMethod.GET))
                .andRespond(withSuccess(
                        VALID_WEATHER_RESPONSE,
                        MediaType.APPLICATION_JSON
                ));

        OpenMeteoWeatherResponse response =
                client.getForecast(-38.68, 178.05);

        assertThat(response.longitude()).isEqualTo(178.038);
        server.verify();
    }

    @Test
    void transportFailureMapsToServiceUnavailableWithoutProviderDetails() {
        ForecastConfigurationProperties properties = properties();
        RestClient.Builder builder = RestClient.builder()
                .baseUrl(properties.marineBaseUrl().toString());
        MockRestServiceServer server = MockRestServiceServer.bindTo(builder).build();
        OpenMeteoMarineForecastClient client =
                new OpenMeteoMarineForecastClient(builder.build(), properties);
        server.expect(once(), method(HttpMethod.GET))
                .andRespond(withException(
                        new SocketTimeoutException("secret URL and coordinate")
                ));

        assertThatThrownBy(() -> client.getForecast(-38.68, 178.05))
                .isInstanceOf(ForecastProviderException.class)
                .hasMessage("Forecast providers are temporarily unavailable");
    }

    @Test
    void malformedJsonMapsToAProviderError() {
        ForecastConfigurationProperties properties = properties();
        RestClient.Builder builder = RestClient.builder()
                .baseUrl(properties.weatherBaseUrl().toString());
        MockRestServiceServer server = MockRestServiceServer.bindTo(builder).build();
        OpenMeteoWeatherForecastClient client =
                new OpenMeteoWeatherForecastClient(builder.build(), properties);
        server.expect(once(), method(HttpMethod.GET))
                .andRespond(withSuccess("{", MediaType.APPLICATION_JSON));

        assertThatThrownBy(() -> client.getForecast(-38.68, 178.05))
                .isInstanceOf(ForecastProviderException.class)
                .hasMessage("Forecast data could not be retrieved");
    }

    @Test
    void providerHttpErrorsMapWithoutReturningTheRawBody() {
        ForecastConfigurationProperties properties = properties();
        RestClient.Builder builder = RestClient.builder()
                .baseUrl(properties.marineBaseUrl().toString());
        MockRestServiceServer server = MockRestServiceServer.bindTo(builder).build();
        OpenMeteoMarineForecastClient client =
                new OpenMeteoMarineForecastClient(builder.build(), properties);
        server.expect(once(), method(HttpMethod.GET))
                .andRespond(withStatus(HttpStatus.BAD_GATEWAY)
                        .body("private upstream diagnostic"));

        assertThatThrownBy(() -> client.getForecast(-38.68, 178.05))
                .isInstanceOf(ForecastProviderException.class)
                .hasMessage("Forecast data could not be retrieved")
                .message()
                .doesNotContain("private upstream diagnostic");
    }

    private static ForecastConfigurationProperties properties() {
        return new ForecastConfigurationProperties(
                URI.create("https://marine.example.test/v1/marine"),
                URI.create("https://weather.example.test/v1/forecast"),
                ZoneId.of("Pacific/Auckland"),
                7,
                Duration.ofSeconds(2),
                Duration.ofSeconds(5),
                Duration.ofMinutes(30),
                1_000
        );
    }
}
