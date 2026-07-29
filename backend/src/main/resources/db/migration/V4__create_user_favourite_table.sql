CREATE TABLE user_favourite (
    user_id BIGINT NOT NULL,
    surf_spot_id BIGINT NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT user_favourite_primary_key PRIMARY KEY (user_id, surf_spot_id),
    CONSTRAINT user_favourite_user_fk
        FOREIGN KEY (user_id) REFERENCES app_user (id) ON DELETE CASCADE,
    CONSTRAINT user_favourite_surf_spot_fk
        FOREIGN KEY (surf_spot_id) REFERENCES surf_spot (id) ON DELETE CASCADE
);

CREATE INDEX user_favourite_surf_spot_idx ON user_favourite (surf_spot_id);
