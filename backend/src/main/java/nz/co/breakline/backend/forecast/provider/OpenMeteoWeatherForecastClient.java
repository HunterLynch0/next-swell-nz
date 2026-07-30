package nz.co.breakline.backend.forecast.provider;

import nz.co.breakline.backend.forecast.ForecastConfigurationProperties;
import nz.co.breakline.backend.forecast.ForecastProviderException;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.http.client.ClientHttpRequestFactoryBuilder;
import org.springframework.boot.http.client.HttpClientSettings;
import org.springframework.http.client.ClientHttpRequestFactory;
import org.springframework.stereotype.Component;
import org.springframework.web.client.ResourceAccessException;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;
import org.springframework.web.client.RestClientResponseException;

import java.util.List;

@Component
public class OpenMeteoWeatherForecastClient implements WeatherForecastClient {

    static final List<String> HOURLY_VARIABLES = List.of(
            "wind_speed_10m",
            "wind_direction_10m",
            "wind_gusts_10m",
            "weather_code"
    );

    private final RestClient restClient;
    private final ForecastConfigurationProperties properties;

    @Autowired
    public OpenMeteoWeatherForecastClient(
            RestClient.Builder restClientBuilder,
            ForecastConfigurationProperties properties
    ) {
        HttpClientSettings settings = HttpClientSettings.defaults()
                .withConnectTimeout(properties.connectTimeout())
                .withReadTimeout(properties.responseTimeout());
        ClientHttpRequestFactory requestFactory =
                ClientHttpRequestFactoryBuilder.detect().build(settings);
        this.properties = properties;
        this.restClient = restClientBuilder
                .requestFactory(requestFactory)
                .baseUrl(properties.weatherBaseUrl().toString())
                .build();
    }

    OpenMeteoWeatherForecastClient(
            RestClient restClient,
            ForecastConfigurationProperties properties
    ) {
        this.restClient = restClient;
        this.properties = properties;
    }

    @Override
    public OpenMeteoWeatherResponse getForecast(
            double latitude,
            double longitude
    ) {
        try {
            OpenMeteoWeatherResponse response = restClient.get()
                    .uri(uriBuilder -> uriBuilder
                            .queryParam("latitude", latitude)
                            .queryParam("longitude", longitude)
                            .queryParam("hourly", String.join(",", HOURLY_VARIABLES))
                            .queryParam("timezone", properties.timezone().getId())
                            .queryParam("forecast_days", properties.days())
                            .queryParam("wind_speed_unit", "kn")
                            .queryParam("cell_selection", "nearest")
                            .build())
                    .retrieve()
                    .body(OpenMeteoWeatherResponse.class);

            if (response == null) {
                throw ForecastProviderException.badResponse(null);
            }
            return response;
        } catch (ForecastProviderException exception) {
            throw exception;
        } catch (ResourceAccessException exception) {
            throw ForecastProviderException.unavailable(exception);
        } catch (RestClientResponseException exception) {
            throw ForecastProviderException.badResponse(exception);
        } catch (RestClientException exception) {
            throw ForecastProviderException.badResponse(exception);
        }
    }
}
