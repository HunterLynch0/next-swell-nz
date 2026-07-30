package nz.co.breakline.backend.forecast.provider;

public interface WeatherForecastClient {

    OpenMeteoWeatherResponse getForecast(double latitude, double longitude);
}
