-- The "keep my version" conflict choice is now stored as 'tidewell'.
ALTER TABLE user_settings DROP CONSTRAINT user_settings_sync_conflict_policy_check;
ALTER TABLE external_event_mappings DROP CONSTRAINT external_event_mappings_pending_resolution_check;
ALTER TABLE sync_conflicts DROP CONSTRAINT sync_conflicts_resolution_check;
ALTER TABLE google_task_links DROP CONSTRAINT google_task_links_resolution_check;

UPDATE user_settings SET sync_conflict_policy = 'tidewell' WHERE sync_conflict_policy = 'prosepect';
UPDATE external_event_mappings SET pending_resolution = 'tidewell' WHERE pending_resolution = 'prosepect';
UPDATE sync_conflicts SET resolution = 'tidewell' WHERE resolution = 'prosepect';
UPDATE google_task_links SET resolution = 'tidewell' WHERE resolution = 'prosepect';

ALTER TABLE user_settings ADD CONSTRAINT user_settings_sync_conflict_policy_check
    CHECK (sync_conflict_policy IN ('ask', 'latest', 'google', 'tidewell'));
ALTER TABLE external_event_mappings ADD CONSTRAINT external_event_mappings_pending_resolution_check
    CHECK (pending_resolution IN ('google', 'tidewell', 'latest'));
ALTER TABLE sync_conflicts ADD CONSTRAINT sync_conflicts_resolution_check
    CHECK (resolution IN ('google', 'tidewell', 'latest'));
ALTER TABLE google_task_links ADD CONSTRAINT google_task_links_resolution_check
    CHECK (resolution IN ('google', 'tidewell'));
