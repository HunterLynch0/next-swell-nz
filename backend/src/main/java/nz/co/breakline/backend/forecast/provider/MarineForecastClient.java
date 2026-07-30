package nz.co.breakline.backend.forecast.provider;

public interface MarineForecastClient {

    OpenMeteoMarineResponse getForecast(double latitude, double longitude);
}
