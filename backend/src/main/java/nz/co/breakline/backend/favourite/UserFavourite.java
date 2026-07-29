package nz.co.breakline.backend.favourite;

import jakarta.persistence.Column;
import jakarta.persistence.EmbeddedId;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.MapsId;
import jakarta.persistence.Table;
import nz.co.breakline.backend.auth.AppUser;
import nz.co.breakline.backend.spot.SurfSpot;

import java.time.OffsetDateTime;

@Entity
@Table(name = "user_favourite")
public class UserFavourite {

    @EmbeddedId
    private UserFavouriteId id;

    @MapsId("userId")
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "user_id", nullable = false)
    private AppUser user;

    @MapsId("surfSpotId")
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "surf_spot_id", nullable = false)
    private SurfSpot surfSpot;

    @Column(name = "created_at", nullable = false)
    private OffsetDateTime createdAt;

    protected UserFavourite() {
    }

    public SurfSpot getSurfSpot() {
        return surfSpot;
    }
}
