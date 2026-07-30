package nz.co.breakline.backend.forecast;

import nz.co.breakline.backend.forecast.provider.MarineForecastClient;
import nz.co.breakline.backend.forecast.provider.WeatherForecastClient;
import org.springframework.cache.annotation.Cacheable;
import org.springframework.stereotype.Service;

@Service
class CoordinateForecastService {

    private final MarineForecastClient marineClient;
    private final WeatherForecastClient weatherClient;
    private final ForecastDataMerger dataMerger;

    CoordinateForecastService(
            MarineForecastClient marineClient,
            WeatherForecastClient weatherClient,
            ForecastDataMerger dataMerger
    ) {
        this.marineClient = marineClient;
        this.weatherClient = weatherClient;
        this.dataMerger = dataMerger;
    }

    @Cacheable(
            cacheNames = ForecastCacheConfiguration.SURF_FORECAST_CACHE,
            key = "@forecastCoordinateKey.key(#p0, #p1)",
            sync = true
    )
    public CoordinateForecast getForecast(
            double latitude,
            double longitude
    ) {
        return dataMerger.merge(
                marineClient.getForecast(latitude, longitude),
                weatherClient.getForecast(latitude, longitude)
        );
    }
}
