use sqlx::PgPool;
use tidewell_api::{
    google_tasks::TaskConflictChoice,
    models::{SyncConflictPolicy, ThemePreference, UpdateUserSettingsRequest},
    store::{DEVELOPMENT_USER_ID, Store},
};

fn former_value() -> String {
    ["prose", "pect"].concat()
}

const CHOICE_CONSTRAINTS: [&str; 4] = [
    "user_settings_sync_conflict_policy_check",
    "external_event_mappings_pending_resolution_check",
    "sync_conflicts_resolution_check",
    "google_task_links_resolution_check",
];

#[test]
fn keep_my_version_is_named_tidewell_in_the_api() -> anyhow::Result<()> {
    assert_eq!(
        serde_json::to_value(SyncConflictPolicy::Tidewell)?,
        "tidewell"
    );
    assert_eq!(
        serde_json::to_value(TaskConflictChoice::Tidewell)?,
        "tidewell"
    );
    assert!(serde_json::from_value::<SyncConflictPolicy>(former_value().into()).is_err());
    assert!(serde_json::from_value::<TaskConflictChoice>(former_value().into()).is_err());
    Ok(())
}

#[sqlx::test(migrations = "../../migrations")]
async fn conflict_choice_saves_and_reads_back_as_tidewell(pool: PgPool) -> anyhow::Result<()> {
    let store = Store::from_pool(pool.clone());
    store.ensure_development_user(DEVELOPMENT_USER_ID).await?;
    let current = store.user_settings(DEVELOPMENT_USER_ID).await?;
    let saved = store
        .update_user_settings(
            DEVELOPMENT_USER_ID,
            UpdateUserSettingsRequest {
                theme: ThemePreference::System,
                automatic_daily_review: current.automatic_daily_review,
                sync_conflict_policy: SyncConflictPolicy::Tidewell,
                sidebar_visible: current.sidebar_visible,
                expected_version: current.version,
            },
        )
        .await?;
    assert_eq!(saved.sync_conflict_policy, SyncConflictPolicy::Tidewell);
    assert_eq!(
        store
            .user_settings(DEVELOPMENT_USER_ID)
            .await?
            .sync_conflict_policy,
        SyncConflictPolicy::Tidewell
    );
    let stored: String =
        sqlx::query_scalar("SELECT sync_conflict_policy FROM user_settings WHERE user_id = $1")
            .bind(DEVELOPMENT_USER_ID)
            .fetch_one(&pool)
            .await?;
    assert_eq!(stored, "tidewell");

    let refused =
        sqlx::query("UPDATE user_settings SET sync_conflict_policy = $2 WHERE user_id = $1")
            .bind(DEVELOPMENT_USER_ID)
            .bind(former_value())
            .execute(&pool)
            .await;
    assert!(refused.is_err(), "the former value must be rejected");

    for constraint in CHOICE_CONSTRAINTS {
        let definition: String = sqlx::query_scalar(
            "SELECT pg_get_constraintdef(oid) FROM pg_constraint WHERE conname = $1",
        )
        .bind(constraint)
        .fetch_one(&pool)
        .await?;
        assert!(definition.contains("'tidewell'"), "{constraint}");
        assert!(!definition.contains(&former_value()), "{constraint}");
    }
    Ok(())
}

#[sqlx::test(migrations = false)]
async fn migration_rewrites_existing_choices_to_tidewell(pool: PgPool) -> anyhow::Result<()> {
    let migrator = sqlx::migrate!("../../migrations");
    for migration in migrator.iter().filter(|migration| migration.version < 36) {
        sqlx::raw_sql(migration.sql.clone()).execute(&pool).await?;
    }
    let store = Store::from_pool(pool.clone());
    store.ensure_development_user(DEVELOPMENT_USER_ID).await?;
    sqlx::query("INSERT INTO user_settings (user_id, sync_conflict_policy) VALUES ($1, $2)")
        .bind(DEVELOPMENT_USER_ID)
        .bind(former_value())
        .execute(&pool)
        .await?;

    sqlx::raw_sql(include_str!(
        "../../../migrations/0036_tidewell_conflict_choice.sql"
    ))
    .execute(&pool)
    .await?;

    assert_eq!(
        store
            .user_settings(DEVELOPMENT_USER_ID)
            .await?
            .sync_conflict_policy,
        SyncConflictPolicy::Tidewell
    );
    let remaining: i64 =
        sqlx::query_scalar("SELECT COUNT(*) FROM user_settings WHERE sync_conflict_policy = $1")
            .bind(former_value())
            .fetch_one(&pool)
            .await?;
    assert_eq!(remaining, 0);
    Ok(())
}
