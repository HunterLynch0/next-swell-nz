package nz.co.breakline.backend.favourite;

import nz.co.breakline.backend.spot.ApiErrorResponse;
import nz.co.breakline.backend.spot.SurfSpotNotFoundException;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestControllerAdvice;

@RestControllerAdvice(assignableTypes = UserFavouriteController.class)
public class UserFavouriteExceptionHandler {

    @ExceptionHandler(SurfSpotNotFoundException.class)
    @ResponseStatus(HttpStatus.NOT_FOUND)
    public ApiErrorResponse handleNotFound(SurfSpotNotFoundException exception) {
        return new ApiErrorResponse("SPOT_NOT_FOUND", exception.getMessage());
    }
}
