package nz.co.breakline.backend.favourite;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;

public interface UserFavouriteRepository
        extends JpaRepository<UserFavourite, UserFavouriteId> {

    List<UserFavourite> findAllByUser_IdOrderBySurfSpot_NameAsc(Long userId);

    @Modifying
    @Query(
            value = """
                    INSERT INTO user_favourite (user_id, surf_spot_id)
                    VALUES (:userId, :spotId)
                    ON CONFLICT (user_id, surf_spot_id) DO NOTHING
                    """,
            nativeQuery = true
    )
    int insertFavourite(
            @Param("userId") Long userId,
            @Param("spotId") Long spotId
    );

    @Modifying
    @Query(
            value = """
                    DELETE FROM user_favourite
                    WHERE user_id = :userId AND surf_spot_id = :spotId
                    """,
            nativeQuery = true
    )
    int deleteFavourite(
            @Param("userId") Long userId,
            @Param("spotId") Long spotId
    );
}
