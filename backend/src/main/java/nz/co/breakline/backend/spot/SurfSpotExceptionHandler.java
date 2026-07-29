package nz.co.breakline.backend.spot;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestControllerAdvice;

@RestControllerAdvice(assignableTypes = SurfSpotController.class)
public class SurfSpotExceptionHandler {

    @ExceptionHandler(SurfSpotNotFoundException.class)
    @ResponseStatus(HttpStatus.NOT_FOUND)
    public ApiErrorResponse handleNotFound(SurfSpotNotFoundException exception) {
        return new ApiErrorResponse("SPOT_NOT_FOUND", exception.getMessage());
    }
}
