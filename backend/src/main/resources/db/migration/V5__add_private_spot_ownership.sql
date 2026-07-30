ALTER TABLE surf_spot
    ADD COLUMN created_by_user_id BIGINT,
    ADD COLUMN updated_at TIMESTAMP WITH TIME ZONE;

UPDATE surf_spot
SET updated_at = created_at
WHERE updated_at IS NULL;

ALTER TABLE surf_spot
    ALTER COLUMN updated_at SET NOT NULL,
    ALTER COLUMN updated_at SET DEFAULT CURRENT_TIMESTAMP,
    DROP CONSTRAINT surf_spot_region_not_blank,
    ADD CONSTRAINT surf_spot_region_valid CHECK (
        spot_type = 'USER_CREATED' OR length(trim(region)) > 0
    ),
    ADD CONSTRAINT surf_spot_owner_fk
        FOREIGN KEY (created_by_user_id)
        REFERENCES app_user (id)
        ON DELETE CASCADE,
    ADD CONSTRAINT surf_spot_ownership_visibility_valid CHECK (
        (
            spot_type = 'KNOWN'
            AND visibility = 'PUBLIC'
            AND created_by_user_id IS NULL
        )
        OR
        (
            spot_type = 'USER_CREATED'
            AND visibility = 'PRIVATE'
            AND created_by_user_id IS NOT NULL
        )
    );

CREATE INDEX surf_spot_created_by_user_idx
    ON surf_spot (created_by_user_id);
