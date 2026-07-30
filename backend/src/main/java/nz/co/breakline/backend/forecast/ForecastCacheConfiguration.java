package nz.co.breakline.backend.forecast;

import com.github.benmanes.caffeine.cache.Caffeine;
import org.springframework.cache.CacheManager;
import org.springframework.cache.annotation.EnableCaching;
import org.springframework.cache.caffeine.CaffeineCacheManager;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

import java.time.Clock;

@Configuration(proxyBeanMethods = false)
@EnableCaching
public class ForecastCacheConfiguration {

    public static final String SURF_FORECAST_CACHE = "surfForecastByCoordinate";

    @Bean
    CacheManager forecastCacheManager(ForecastConfigurationProperties properties) {
        CaffeineCacheManager cacheManager =
                new CaffeineCacheManager(SURF_FORECAST_CACHE);
        cacheManager.setCaffeine(Caffeine.newBuilder()
                .expireAfterWrite(properties.cacheExpiry())
                .maximumSize(properties.cacheMaximumSize())
                .recordStats());
        return cacheManager;
    }

    @Bean
    Clock forecastClock() {
        return Clock.systemUTC();
    }
}
