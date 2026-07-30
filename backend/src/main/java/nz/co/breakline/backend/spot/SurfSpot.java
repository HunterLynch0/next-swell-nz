package nz.co.breakline.backend.spot;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.FetchType;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import nz.co.breakline.backend.auth.AppUser;

import java.time.OffsetDateTime;

@Entity
@Table(name = "surf_spot")
public class SurfSpot {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @NotBlank
    @Size(max = 100)
    @Column(nullable = false, unique = true, length = 100)
    private String slug;

    @NotBlank
    @Size(max = 150)
    @Column(nullable = false, length = 150)
    private String name;

    @Size(max = 150)
    @Column(nullable = false, length = 150)
    private String region;

    @Size(max = 150)
    @Column(length = 150)
    private String subregion;

    @Enumerated(EnumType.STRING)
    @Column(name = "break_type", length = 30)
    private BreakType breakType;

    @NotNull
    @DecimalMin("-90.0")
    @DecimalMax("90.0")
    @Column(nullable = false)
    private Double latitude;

    @NotNull
    @DecimalMin("-180.0")
    @DecimalMax("180.0")
    @Column(nullable = false)
    private Double longitude;

    @DecimalMin("-90.0")
    @DecimalMax("90.0")
    @Column(name = "forecast_latitude")
    private Double forecastLatitude;

    @DecimalMin("-180.0")
    @DecimalMax("180.0")
    @Column(name = "forecast_longitude")
    private Double forecastLongitude;

    @NotNull
    @Enumerated(EnumType.STRING)
    @Column(name = "spot_type", nullable = false, length = 30)
    private SpotType spotType;

    @NotNull
    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 30)
    private SpotVisibility visibility;

    @NotNull
    @Column(name = "created_at", nullable = false)
    private OffsetDateTime createdAt;

    @NotNull
    @Column(name = "updated_at", nullable = false)
    private OffsetDateTime updatedAt;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "created_by_user_id")
    private AppUser createdBy;

    @Size(max = 200)
    @Column(name = "source_name", length = 200)
    private String sourceName;

    @Size(max = 1000)
    @Column(name = "source_reference", length = 1000)
    private String sourceReference;

    protected SurfSpot() {
    }

    SurfSpot(
            Long id,
            String slug,
            String name,
            String region,
            Double latitude,
            Double longitude,
            SpotType spotType,
            SpotVisibility visibility,
            OffsetDateTime createdAt
    ) {
        this(
                id,
                slug,
                name,
                region,
                latitude,
                longitude,
                spotType,
                visibility,
                createdAt,
                createdAt,
                null
        );
    }

    SurfSpot(
            Long id,
            String slug,
            String name,
            String region,
            Double latitude,
            Double longitude,
            SpotType spotType,
            SpotVisibility visibility,
            OffsetDateTime createdAt,
            OffsetDateTime updatedAt,
            AppUser createdBy
    ) {
        this.id = id;
        this.slug = slug;
        this.name = name;
        this.region = region;
        this.subregion = null;
        this.breakType = null;
        this.latitude = latitude;
        this.longitude = longitude;
        this.forecastLatitude = null;
        this.forecastLongitude = null;
        this.spotType = spotType;
        this.visibility = visibility;
        this.createdAt = createdAt;
        this.updatedAt = updatedAt;
        this.createdBy = createdBy;
        this.sourceName = null;
        this.sourceReference = null;
    }

    static SurfSpot privateUserSpot(
            String slug,
            String name,
            String region,
            Double latitude,
            Double longitude,
            OffsetDateTime timestamp,
            AppUser owner
    ) {
        return new SurfSpot(
                null,
                slug,
                name,
                region,
                latitude,
                longitude,
                SpotType.USER_CREATED,
                SpotVisibility.PRIVATE,
                timestamp,
                timestamp,
                owner
        );
    }

    void updatePrivateDetails(
            String name,
            String region,
            Double latitude,
            Double longitude,
            OffsetDateTime timestamp
    ) {
        this.name = name;
        this.region = region;
        this.latitude = latitude;
        this.longitude = longitude;
        this.updatedAt = timestamp;
    }

    public Long getId() {
        return id;
    }

    public String getSlug() {
        return slug;
    }

    public String getName() {
        return name;
    }

    public String getRegion() {
        return region;
    }

    public String getSubregion() {
        return subregion;
    }

    public BreakType getBreakType() {
        return breakType;
    }

    public Double getLatitude() {
        return latitude;
    }

    public Double getLongitude() {
        return longitude;
    }

    public Double getForecastLatitude() {
        return forecastLatitude;
    }

    public Double getForecastLongitude() {
        return forecastLongitude;
    }

    public SpotType getSpotType() {
        return spotType;
    }

    public SpotVisibility getVisibility() {
        return visibility;
    }

    public OffsetDateTime getCreatedAt() {
        return createdAt;
    }

    public OffsetDateTime getUpdatedAt() {
        return updatedAt;
    }

    public AppUser getCreatedBy() {
        return createdBy;
    }

    public String getSourceName() {
        return sourceName;
    }

    public String getSourceReference() {
        return sourceReference;
    }
}
