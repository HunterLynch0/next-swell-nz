package nz.co.breakline.backend.forecast;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.validation.annotation.Validated;

import java.net.URI;
import java.time.Duration;
import java.time.ZoneId;

@Validated
@ConfigurationProperties("forecast")
public record ForecastConfigurationProperties(
        @NotNull URI marineBaseUrl,
        @NotNull URI weatherBaseUrl,
        @NotNull ZoneId timezone,
        @Min(1) @Max(16) int days,
        @NotNull Duration connectTimeout,
        @NotNull Duration responseTimeout,
        @NotNull Duration cacheExpiry,
        @Positive long cacheMaximumSize
) {
}
