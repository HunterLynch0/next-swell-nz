package nz.co.breakline.backend.favourite;

import jakarta.persistence.Column;
import jakarta.persistence.Embeddable;

import java.io.Serializable;
import java.util.Objects;

@Embeddable
public class UserFavouriteId implements Serializable {

    @Column(name = "user_id")
    private Long userId;

    @Column(name = "surf_spot_id")
    private Long surfSpotId;

    protected UserFavouriteId() {
    }

    public UserFavouriteId(Long userId, Long surfSpotId) {
        this.userId = userId;
        this.surfSpotId = surfSpotId;
    }

    @Override
    public boolean equals(Object other) {
        if (this == other) {
            return true;
        }
        if (!(other instanceof UserFavouriteId that)) {
            return false;
        }
        return Objects.equals(userId, that.userId)
                && Objects.equals(surfSpotId, that.surfSpotId);
    }

    @Override
    public int hashCode() {
        return Objects.hash(userId, surfSpotId);
    }
}
