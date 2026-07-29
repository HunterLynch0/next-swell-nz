-- Prototype seed coordinates reused from the interactive-map milestone.
-- Verify all coordinates against an authoritative source before production use.
INSERT INTO surf_spot (slug, name, region, latitude, longitude, spot_type, visibility)
VALUES
    ('manu-bay', 'Manu Bay', 'Waikato', -37.825, 174.798, 'KNOWN', 'PUBLIC'),
    ('ngarunui-beach', 'Ngarunui Beach', 'Waikato', -37.807, 174.856, 'KNOWN', 'PUBLIC'),
    ('piha', 'Piha', 'Auckland', -36.955, 174.469, 'KNOWN', 'PUBLIC'),
    ('muriwai', 'Muriwai', 'Auckland', -36.817, 174.427, 'KNOWN', 'PUBLIC'),
    ('whangamata', 'Whangamatā', 'Coromandel', -37.214, 175.875, 'KNOWN', 'PUBLIC'),
    ('mount-maunganui', 'Mount Maunganui', 'Bay of Plenty', -37.632, 176.181, 'KNOWN', 'PUBLIC'),
    ('wainui-beach', 'Wainui Beach', 'Tairāwhiti', -38.685, 178.056, 'KNOWN', 'PUBLIC'),
    ('lyall-bay', 'Lyall Bay', 'Wellington', -41.329, 174.796, 'KNOWN', 'PUBLIC'),
    ('st-clair', 'St Clair', 'Otago', -45.912, 170.489, 'KNOWN', 'PUBLIC'),
    ('new-brighton', 'New Brighton', 'Canterbury', -43.507, 172.731, 'KNOWN', 'PUBLIC');
