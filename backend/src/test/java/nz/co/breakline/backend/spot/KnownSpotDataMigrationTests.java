package nz.co.breakline.backend.spot;

import org.apache.commons.csv.CSVFormat;
import org.apache.commons.csv.CSVParser;
import org.apache.commons.csv.CSVRecord;
import org.junit.jupiter.api.Test;

import java.io.IOException;
import java.io.InputStream;
import java.nio.ByteBuffer;
import java.nio.charset.CodingErrorAction;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.util.HashSet;
import java.util.HexFormat;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.regex.Pattern;

import static org.assertj.core.api.Assertions.assertThat;

class KnownSpotDataMigrationTests {

    private static final String CSV_RESOURCE =
            "data/nz-known-surf-spots.csv";
    private static final String MIGRATION_RESOURCE =
            "db/migration/V6__import_known_surf_spots.sql";
    private static final List<String> EXPECTED_HEADERS = List.of(
            "name",
            "slug",
            "region",
            "subregion",
            "break_type",
            "latitude",
            "longitude",
            "forecast_latitude",
            "forecast_longitude",
            "public_access",
            "source_name",
            "source_reference"
    );
    private static final Set<String> REQUIRED_FIELDS = Set.of(
            "name",
            "slug",
            "region",
            "break_type",
            "latitude",
            "longitude"
    );
    private static final Set<String> EXPECTED_V2_CONFLICTS = Set.of(
            "lyall-bay",
            "manu-bay",
            "muriwai",
            "new-brighton",
            "piha",
            "st-clair"
    );
    private static final Map<String, String> EXISTING_MIGRATION_CHECKSUMS =
            Map.of(
                    "db/migration/V1__create_surf_spot_table.sql",
                    "624a12468889fa131baa154c18d3533441f9830359553c8849c86cb57aad99fb",
                    "db/migration/V2__seed_known_surf_spots.sql",
                    "8aae69590519dd161426798df8fce26b31674afb04f73103903f5f46e0bb9e85",
                    "db/migration/V3__create_app_user_table.sql",
                    "4164dcfb574deec82c8f9956eb5353b9dcd1421e5a754fe83071c597f6fae659",
                    "db/migration/V4__create_user_favourite_table.sql",
                    "cb237bbee54b7dc06fe53d50e0d5ab95d60cfc599dcd8da1049f14e932d612b2",
                    "db/migration/V5__add_private_spot_ownership.sql",
                    "8dea0c55d3b953145581d007d3e9a95c91f01e85e1cbc84e0d085da71643c24e"
            );

    @Test
    void validatesEveryCuratedCsvRecordBeforeMigrationGeneration()
            throws IOException {
        List<CSVRecord> records = parseCsv();
        Set<String> slugs = new HashSet<>();
        int gisborneRecords = 0;
        int completeForecastCoordinatePairs = 0;

        assertThat(records).hasSize(100);
        for (CSVRecord record : records) {
            long csvRow = record.getRecordNumber() + 1;

            assertThat(record.isConsistent())
                    .as("CSV row %d has exactly the expected fields", csvRow)
                    .isTrue();
            for (String header : EXPECTED_HEADERS) {
                String value = record.get(header);
                assertThat(value)
                        .as("CSV row %d field %s is trimmed", csvRow, header)
                        .isEqualTo(value.trim())
                        .isNotEqualToIgnoringCase("null");
            }
            for (String field : REQUIRED_FIELDS) {
                assertThat(record.get(field))
                        .as("CSV row %d required field %s", csvRow, field)
                        .isNotBlank();
            }

            assertThat(slugs.add(record.get("slug")))
                    .as("CSV row %d has a unique slug", csvRow)
                    .isTrue();
            validateCoordinate(record, "latitude", -90, 90);
            validateCoordinate(record, "longitude", -180, 180);

            String forecastLatitude = record.get("forecast_latitude");
            String forecastLongitude = record.get("forecast_longitude");
            assertThat(forecastLatitude.isBlank())
                    .as("CSV row %d forecast coordinates form a pair", csvRow)
                    .isEqualTo(forecastLongitude.isBlank());
            if (!forecastLatitude.isBlank()) {
                validateCoordinate(record, "forecast_latitude", -90, 90);
                validateCoordinate(record, "forecast_longitude", -180, 180);
                completeForecastCoordinatePairs++;
            }

            assertThat(record.get("public_access"))
                    .as("CSV row %d public_access is a boolean", csvRow)
                    .isIn("True", "False", "true", "false");
            assertThat(Boolean.parseBoolean(record.get("public_access")))
                    .as("CSV row %d is a public known spot", csvRow)
                    .isTrue();
            validateBreakType(record);

            if ("Gisborne".equals(record.get("region"))) {
                gisborneRecords++;
            }
        }

        assertThat(slugs).hasSize(100);
        assertThat(gisborneRecords).isEqualTo(15);
        assertThat(completeForecastCoordinatePairs).isZero();
    }

    @Test
    void migrationContainsEveryValidatedPublicKnownSpotAndIsConflictSafe()
            throws IOException {
        String migration = readUtf8Resource(MIGRATION_RESOURCE);
        List<CSVRecord> records = parseCsv();
        long insertedTuples = Pattern.compile("^    \\('", Pattern.MULTILINE)
                .matcher(migration)
                .results()
                .count();
        long nullForecastPairs = Pattern.compile(
                        ", NULL, NULL, 'KNOWN', 'PUBLIC',"
                )
                .matcher(migration)
                .results()
                .count();

        assertThat(insertedTuples).isEqualTo(100);
        assertThat(nullForecastPairs).isEqualTo(100);
        assertThat(migration)
                .contains("ON CONFLICT (slug) DO NOTHING")
                .contains("spot_type")
                .contains("visibility")
                .contains("'KNOWN'")
                .contains("'PUBLIC'")
                .doesNotContain(
                        "TRUNCATE ",
                        "DELETE FROM surf_spot",
                        "setval(",
                        "created_by_user_id"
                );

        for (CSVRecord record : records) {
            assertThat(migration)
                    .as("migration contains slug %s", record.get("slug"))
                    .contains("('" + sqlEscape(record.get("slug")) + "',");
        }
    }

    @Test
    void existingSeedConflictsArePreservedAndNinetyFourRowsAreNew()
            throws IOException {
        Set<String> csvSlugs = new HashSet<>();
        for (CSVRecord record : parseCsv()) {
            csvSlugs.add(record.get("slug"));
        }

        String existingSeed = readUtf8Resource(
                "db/migration/V2__seed_known_surf_spots.sql"
        );
        Set<String> existingSlugs = new HashSet<>();
        Pattern.compile("\\('([^']+)'")
                .matcher(existingSeed)
                .results()
                .forEach(result -> existingSlugs.add(result.group(1)));

        Set<String> conflicts = new HashSet<>(csvSlugs);
        conflicts.retainAll(existingSlugs);

        assertThat(conflicts).isEqualTo(EXPECTED_V2_CONFLICTS);
        assertThat(csvSlugs.size() - conflicts.size()).isEqualTo(94);
        assertThat(readUtf8Resource(MIGRATION_RESOURCE))
                .contains("ON CONFLICT (slug) DO NOTHING")
                .doesNotContain("DO UPDATE");
    }

    @Test
    void previouslyAppliedMigrationFilesRemainUnchanged()
            throws IOException, NoSuchAlgorithmException {
        for (Map.Entry<String, String> entry
                : EXISTING_MIGRATION_CHECKSUMS.entrySet()) {
            byte[] bytes = readResourceBytes(entry.getKey());
            String checksum = HexFormat.of().formatHex(
                    MessageDigest.getInstance("SHA-256").digest(bytes)
            );

            assertThat(checksum)
                    .as("%s checksum", entry.getKey())
                    .isEqualTo(entry.getValue());
        }
    }

    private static List<CSVRecord> parseCsv() throws IOException {
        String csv = readUtf8Resource(CSV_RESOURCE);
        CSVFormat format = CSVFormat.DEFAULT.builder()
                .setHeader()
                .setSkipHeaderRecord(true)
                .get();

        try (CSVParser parser = CSVParser.parse(csv, format)) {
            assertThat(parser.getHeaderNames())
                    .containsExactlyElementsOf(EXPECTED_HEADERS);
            return parser.getRecords();
        }
    }

    private static void validateCoordinate(
            CSVRecord record,
            String field,
            double minimum,
            double maximum
    ) {
        long csvRow = record.getRecordNumber() + 1;
        double value;
        try {
            value = Double.parseDouble(record.get(field));
        } catch (NumberFormatException exception) {
            throw new AssertionError(
                    "CSV row " + csvRow + " field " + field
                            + " is not numeric",
                    exception
            );
        }

        assertThat(value)
                .as("CSV row %d field %s is in range", csvRow, field)
                .isBetween(minimum, maximum);
    }

    private static void validateBreakType(CSVRecord record) {
        long csvRow = record.getRecordNumber() + 1;
        try {
            BreakType.valueOf(record.get("break_type"));
        } catch (IllegalArgumentException exception) {
            throw new AssertionError(
                    "CSV row " + csvRow + " has unsupported break_type "
                            + record.get("break_type"),
                    exception
            );
        }
    }

    private static String sqlEscape(String value) {
        return value.replace("'", "''");
    }

    private static String readUtf8Resource(String resourcePath)
            throws IOException {
        byte[] bytes = readResourceBytes(resourcePath);
        try {
            return StandardCharsets.UTF_8.newDecoder()
                    .onMalformedInput(CodingErrorAction.REPORT)
                    .onUnmappableCharacter(CodingErrorAction.REPORT)
                    .decode(ByteBuffer.wrap(bytes))
                    .toString();
        } catch (java.nio.charset.CharacterCodingException exception) {
            throw new AssertionError(
                    resourcePath + " must be valid UTF-8",
                    exception
            );
        }
    }

    private static byte[] readResourceBytes(String resourcePath)
            throws IOException {
        try (InputStream input = KnownSpotDataMigrationTests.class
                .getClassLoader()
                .getResourceAsStream(resourcePath)) {
            if (input == null) {
                throw new AssertionError(
                        "Missing classpath resource " + resourcePath
                );
            }
            return input.readAllBytes();
        }
    }
}
