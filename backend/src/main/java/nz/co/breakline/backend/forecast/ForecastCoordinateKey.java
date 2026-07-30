package nz.co.breakline.backend.forecast;

import org.springframework.stereotype.Component;

import java.math.BigDecimal;
import java.math.RoundingMode;

@Component("forecastCoordinateKey")
public class ForecastCoordinateKey {

    private static final int SCALE = 3;

    public String key(double latitude, double longitude) {
        return decimal(latitude).toPlainString()
                + ","
                + decimal(longitude).toPlainString();
    }

    public double normalize(double coordinate) {
        return decimal(coordinate).doubleValue();
    }

    private static BigDecimal decimal(double coordinate) {
        BigDecimal rounded = BigDecimal.valueOf(coordinate)
                .setScale(SCALE, RoundingMode.HALF_UP);
        return rounded.signum() == 0 ? BigDecimal.ZERO.setScale(SCALE) : rounded;
    }
}
