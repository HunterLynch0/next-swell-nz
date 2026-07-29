package nz.co.breakline.backend.auth;

import java.util.Map;

public record ValidationErrorResponse(
        String code,
        String message,
        Map<String, String> fields
) {
}
