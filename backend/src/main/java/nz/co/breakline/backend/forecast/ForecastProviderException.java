package nz.co.breakline.backend.forecast;

import org.springframework.http.HttpStatus;

public class ForecastProviderException extends RuntimeException {

    private final HttpStatus status;
    private final String code;

    private ForecastProviderException(
            HttpStatus status,
            String code,
            String message,
            Throwable cause
    ) {
        super(message, cause);
        this.status = status;
        this.code = code;
    }

    public static ForecastProviderException unavailable(Throwable cause) {
        return new ForecastProviderException(
                HttpStatus.SERVICE_UNAVAILABLE,
                "FORECAST_PROVIDER_UNAVAILABLE",
                "Forecast providers are temporarily unavailable",
                cause
        );
    }

    public static ForecastProviderException badResponse(Throwable cause) {
        return new ForecastProviderException(
                HttpStatus.BAD_GATEWAY,
                "FORECAST_PROVIDER_ERROR",
                "Forecast data could not be retrieved",
                cause
        );
    }

    public HttpStatus status() {
        return status;
    }

    public String code() {
        return code;
    }
}
