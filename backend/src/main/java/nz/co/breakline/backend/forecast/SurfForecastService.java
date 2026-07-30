package nz.co.breakline.backend.forecast;

import org.springframework.stereotype.Service;

@Service
class SurfForecastService {

    private final ForecastSpotAccessService accessService;
    private final CoordinateForecastService coordinateService;
    private final ForecastCoordinateKey coordinateKey;

    SurfForecastService(
            ForecastSpotAccessService accessService,
            CoordinateForecastService coordinateService,
            ForecastCoordinateKey coordinateKey
    ) {
        this.accessService = accessService;
        this.coordinateService = coordinateService;
        this.coordinateKey = coordinateKey;
    }

    public SurfForecastResponse getPublicForecast(Long spotId) {
        return responseFor(accessService.getPublicSpot(spotId));
    }

    public SurfForecastResponse getPrivateForecast(
            String subject,
            Long spotId
    ) {
        return responseFor(accessService.getOwnedPrivateSpot(subject, spotId));
    }

    private SurfForecastResponse responseFor(
            ForecastSpotAccessService.ForecastSpot spot
    ) {
        CoordinateForecast coordinateForecast = coordinateService.getForecast(
                coordinateKey.normalize(spot.selectedForecastLatitude()),
                coordinateKey.normalize(spot.selectedForecastLongitude())
        );

        return new SurfForecastResponse(
                spot.id(),
                spot.name(),
                new ForecastLocationResponse(
                        spot.latitude(),
                        spot.longitude()
                ),
                coordinateForecast.marineGridLocation(),
                coordinateForecast.weatherGridLocation(),
                coordinateForecast.timezone(),
                coordinateForecast.retrievedAt(),
                coordinateForecast.hourly()
        );
    }
}
