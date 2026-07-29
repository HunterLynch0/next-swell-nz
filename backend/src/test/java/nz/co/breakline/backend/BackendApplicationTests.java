package nz.co.breakline.backend;

import org.junit.jupiter.api.Test;
import org.springframework.boot.autoconfigure.SpringBootApplication;

import static org.assertj.core.api.Assertions.assertThat;

class BackendApplicationTests {

    @Test
    void applicationEntryPointIsAvailableWithoutStartingExternalInfrastructure() {
        assertThat(BackendApplication.class)
                .hasAnnotation(SpringBootApplication.class);
    }

}
