package nz.co.breakline.backend.forecast;

import nz.co.breakline.backend.spot.ApiErrorResponse;
import nz.co.breakline.backend.spot.SurfSpotNotFoundException;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;

@RestControllerAdvice(assignableTypes = ForecastController.class)
public class ForecastExceptionHandler {

    @ExceptionHandler(SurfSpotNotFoundException.class)
    public ResponseEntity<ApiErrorResponse> handleNotFound(
            SurfSpotNotFoundException exception
    ) {
        return ResponseEntity.status(HttpStatus.NOT_FOUND)
                .body(new ApiErrorResponse(
                        "SPOT_NOT_FOUND",
                        exception.getMessage()
                ));
    }

    @ExceptionHandler(ForecastProviderException.class)
    public ResponseEntity<ApiErrorResponse> handleProviderError(
            ForecastProviderException exception
    ) {
        return ResponseEntity.status(exception.status())
                .body(new ApiErrorResponse(
                        exception.code(),
                        exception.getMessage()
                ));
    }

    @ExceptionHandler(ForecastDataException.class)
    public ResponseEntity<ApiErrorResponse> handleProviderDataError() {
        return ResponseEntity.status(HttpStatus.BAD_GATEWAY)
                .body(new ApiErrorResponse(
                        "FORECAST_DATA_INVALID",
                        "Forecast data could not be processed"
                ));
    }
}
