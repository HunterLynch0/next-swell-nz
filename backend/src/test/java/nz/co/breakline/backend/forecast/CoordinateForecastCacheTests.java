package nz.co.breakline.backend.forecast;

import com.github.benmanes.caffeine.cache.Caffeine;
import nz.co.breakline.backend.forecast.provider.MarineForecastClient;
import nz.co.breakline.backend.forecast.provider.OpenMeteoMarineResponse;
import nz.co.breakline.backend.forecast.provider.OpenMeteoWeatherResponse;
import nz.co.breakline.backend.forecast.provider.WeatherForecastClient;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.cache.CacheManager;
import org.springframework.cache.annotation.EnableCaching;
import org.springframework.cache.caffeine.CaffeineCacheManager;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.test.context.junit.jupiter.SpringJUnitConfig;

import java.util.List;

import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyDouble;
import static org.mockito.Mockito.clearInvocations;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.reset;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@SpringJUnitConfig(CoordinateForecastCacheTests.CacheTestConfiguration.class)
class CoordinateForecastCacheTests {

    @Autowired
    private CoordinateForecastService service;

    @Autowired
    private MarineForecastClient marineClient;

    @Autowired
    private WeatherForecastClient weatherClient;

    @Autowired
    private ForecastDataMerger merger;

    @Autowired
    private CacheManager cacheManager;

    @BeforeEach
    void setUp() {
        reset(marineClient, weatherClient, merger);
        cacheManager.getCache(ForecastCacheConfiguration.SURF_FORECAST_CACHE)
                .clear();
        when(marineClient.getForecast(anyDouble(), anyDouble()))
                .thenReturn(ForecastTestData.marine(
                        List.of("2026-07-30T17:00"),
                        List.of(1.4)
                ));
        when(weatherClient.getForecast(anyDouble(), anyDouble()))
                .thenReturn(ForecastTestData.weather(
                        List.of("2026-07-30T17:00"),
                        List.of(7.0)
                ));
        when(merger.merge(any(), any()))
                .thenReturn(ForecastTestData.coordinateForecast());
    }

    @Test
    void normalizedCoordinateKeyPreventsDuplicateProviderRequests() {
        service.getForecast(-38.68041, 178.05041);
        service.getForecast(-38.68040, 178.05040);

        verify(marineClient, times(1)).getForecast(anyDouble(), anyDouble());
        verify(weatherClient, times(1)).getForecast(anyDouble(), anyDouble());
    }

    @Test
    void failedProviderCallsAreNotCached() {
        when(marineClient.getForecast(anyDouble(), anyDouble()))
                .thenThrow(ForecastProviderException.unavailable(
                        new RuntimeException("timeout")
                ))
                .thenReturn(ForecastTestData.marine(
                        List.of("2026-07-30T17:00"),
                        List.of(1.4)
                ));

        assertThatThrownBy(() ->
                service.getForecast(-38.6804, 178.0504)
        ).isInstanceOf(ForecastProviderException.class);
        clearInvocations(weatherClient, merger);

        service.getForecast(-38.6804, 178.0504);

        verify(marineClient, times(2)).getForecast(anyDouble(), anyDouble());
    }

    @Configuration(proxyBeanMethods = false)
    @EnableCaching
    static class CacheTestConfiguration {

        @Bean
        CoordinateForecastService coordinateForecastService(
                MarineForecastClient marineClient,
                WeatherForecastClient weatherClient,
                ForecastDataMerger merger
        ) {
            return new CoordinateForecastService(
                    marineClient,
                    weatherClient,
                    merger
            );
        }

        @Bean
        MarineForecastClient marineForecastClient() {
            return mock(MarineForecastClient.class);
        }

        @Bean
        WeatherForecastClient weatherForecastClient() {
            return mock(WeatherForecastClient.class);
        }

        @Bean
        ForecastDataMerger forecastDataMerger() {
            return mock(ForecastDataMerger.class);
        }

        @Bean("forecastCoordinateKey")
        ForecastCoordinateKey forecastCoordinateKey() {
            return new ForecastCoordinateKey();
        }

        @Bean
        CacheManager cacheManager() {
            CaffeineCacheManager manager = new CaffeineCacheManager(
                    ForecastCacheConfiguration.SURF_FORECAST_CACHE
            );
            manager.setCaffeine(Caffeine.newBuilder().maximumSize(10));
            return manager;
        }
    }
}
