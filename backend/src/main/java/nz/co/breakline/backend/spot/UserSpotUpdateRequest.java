package nz.co.breakline.backend.spot;

import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record UserSpotUpdateRequest(
        @Pattern(regexp = ".*\\S.*", message = "must not be blank")
        @Size(min = 2, max = 150)
        String name,
        @Size(max = 150)
        String region,
        @DecimalMin("-90.0") @DecimalMax("90.0")
        Double latitude,
        @DecimalMin("-180.0") @DecimalMax("180.0")
        Double longitude
) {
}
