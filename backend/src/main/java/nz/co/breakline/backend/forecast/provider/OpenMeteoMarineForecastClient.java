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
public class OpenMeteoMarineForecastClient implements MarineForecastClient {

    static final List<String> HOURLY_VARIABLES = List.of(
            "wave_height",
            "wave_direction",
            "wave_period",
            "swell_wave_height",
            "swell_wave_direction",
            "swell_wave_period",
            "swell_wave_peak_period",
            "secondary_swell_wave_height",
            "secondary_swell_wave_direction",
            "secondary_swell_wave_period",
            "sea_surface_temperature"
    );

    private final RestClient restClient;
    private final ForecastConfigurationProperties properties;

    @Autowired
    public OpenMeteoMarineForecastClient(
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
                .baseUrl(properties.marineBaseUrl().toString())
                .build();
    }

    OpenMeteoMarineForecastClient(
            RestClient restClient,
            ForecastConfigurationProperties properties
    ) {
        this.restClient = restClient;
        this.properties = properties;
    }

    @Override
    public OpenMeteoMarineResponse getForecast(
            double latitude,
            double longitude
    ) {
        try {
            OpenMeteoMarineResponse response = restClient.get()
                    .uri(uriBuilder -> uriBuilder
                            .queryParam("latitude", latitude)
                            .queryParam("longitude", longitude)
                            .queryParam("hourly", String.join(",", HOURLY_VARIABLES))
                            .queryParam("timezone", properties.timezone().getId())
                            .queryParam("forecast_days", properties.days())
                            .queryParam("cell_selection", "sea")
                            .build())
                    .retrieve()
                    .body(OpenMeteoMarineResponse.class);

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
