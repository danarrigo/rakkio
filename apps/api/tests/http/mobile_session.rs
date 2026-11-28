use super::*;
use base64::{Engine, engine::general_purpose::URL_SAFE_NO_PAD};
use serde_json::{Value, json};

const VERIFIER: &str = "mobile-verifier-0123456789-abcdefghijklmnopqrstuvwxyz";

fn challenge(verifier: &str) -> String {
    URL_SAFE_NO_PAD.encode(Sha256::digest(verifier.as_bytes()))
}

async fn exchange(
    router: &axum::Router,
    code: &str,
    verifier: &str,
) -> anyhow::Result<(StatusCode, Value)> {
    let response = router
        .clone()
        .oneshot(
            Request::builder()
                .method("POST")
                .uri("/api/v1/session/mobile")
                .header(header::CONTENT_TYPE, "application/json")
                .body(Body::from(
                    json!({"code": code, "verifier": verifier}).to_string(),
                ))?,
        )
        .await?;
    let status = response.status();
    let body = to_bytes(response.into_body(), 65536).await?;
    Ok((status, serde_json::from_slice(&body).unwrap_or(Value::Null)))
}

#[sqlx::test(migrations = "../../migrations")]
async fn mobile_login_start_binds_a_valid_challenge(pool: PgPool) -> anyhow::Result<()> {
    let mut config = test_config();
    config.google_oauth = Some(GoogleOAuthConfig {
        client_id: "test-client".to_owned(),
        client_secret: "test-secret".to_owned(),
        redirect_uri: "http://localhost/callback".to_owned(),
        token_encryption_key: "BwcHBwcHBwcHBwcHBwcHBwcHBwcHBwcHBwcHBwcHBwc=".to_owned(),
    });
    let store = Store::from_pool(pool.clone());
    let router = app::build(&config, store.clone())?;
    let legal = "terms_version=2026-10-04&privacy_version=2026-11-04-groups&age_confirmed=true";

    let invalid = router
        .clone()
        .oneshot(
            Request::builder()
                .uri(format!(
                    "/api/v1/auth/google/start?{legal}&mobile_challenge=short"
                ))
                .body(Body::empty())?,
        )
        .await?;
    assert_eq!(invalid.status(), StatusCode::UNPROCESSABLE_ENTITY);

    let expected = challenge(VERIFIER);
    let response = router
        .oneshot(
            Request::builder()
                .uri(format!(
                    "/api/v1/auth/google/start?{legal}&mobile_challenge={expected}"
                ))
                .body(Body::empty())?,
        )
        .await?;
    assert_eq!(response.status(), StatusCode::TEMPORARY_REDIRECT);
    let location = reqwest::Url::parse(response.headers()[header::LOCATION].to_str()?)?;
    assert!(
        !location.as_str().contains(&expected),
        "the challenge stays out of the Google URL"
    );
    let browser_secret = response.headers()[header::SET_COOKIE]
        .to_str()?
        .split(';')
        .next()
        .and_then(|cookie| cookie.split_once('='))
        .map(|(_, value)| value.to_owned())
        .unwrap();
    let state: String = location
        .query_pairs()
        .find(|(key, _)| key == "state")
        .map(|(_, value)| value.into_owned())
        .unwrap();
    let attempt = store
        .consume_google_login_attempt(&state, &browser_secret)
        .await?;
    assert_eq!(attempt.purpose, "login");
    assert_eq!(attempt.mobile_challenge.as_deref(), Some(expected.as_str()));
    Ok(())
}

#[sqlx::test(migrations = "../../migrations")]
async fn mobile_handoff_is_single_use_and_bound_to_the_app_secret(
    pool: PgPool,
) -> anyhow::Result<()> {
    let store = Store::from_pool(pool.clone());
    let router = app::build(&test_config(), store.clone())?;
    let user = store.ensure_development_user(uuid::Uuid::now_v7()).await?;
    let code = store
        .create_mobile_handoff(user.id, &challenge(VERIFIER))
        .await?;

    let (status, _) = exchange(
        &router,
        &code,
        "another-verifier-0123456789-abcdefghijklmnopqrs",
    )
    .await?;
    assert_eq!(
        status,
        StatusCode::FORBIDDEN,
        "a different secret cannot redeem the code"
    );
    let (status, body) = exchange(&router, &code, VERIFIER).await?;
    assert_eq!(status, StatusCode::OK, "{body}");
    assert_eq!(body["user"]["id"], user.id.to_string());
    let token = body["token"].as_str().unwrap().to_owned();
    let (status, _) = exchange(&router, &code, VERIFIER).await?;
    assert_eq!(status, StatusCode::FORBIDDEN, "codes are single use");

    sqlx::query("UPDATE mobile_sign_in_handoffs SET expires_at = NOW() - INTERVAL '1 second'")
        .execute(&pool)
        .await?;
    let expired = store
        .create_mobile_handoff(user.id, &challenge(VERIFIER))
        .await?;
    sqlx::query("UPDATE mobile_sign_in_handoffs SET expires_at = NOW() - INTERVAL '1 second'")
        .execute(&pool)
        .await?;
    let (status, _) = exchange(&router, &expired, VERIFIER).await?;
    assert_eq!(status, StatusCode::FORBIDDEN, "expired codes are rejected");

    // The bearer token authenticates reads and writes without a CSRF token.
    let created = router
        .clone()
        .oneshot(
            Request::builder()
                .method("POST")
                .uri("/api/v1/projects")
                .header(header::AUTHORIZATION, format!("Bearer {token}"))
                .header(header::CONTENT_TYPE, "application/json")
                .body(Body::from(json!({"name": "From the phone"}).to_string()))?,
        )
        .await?;
    assert_eq!(created.status(), StatusCode::CREATED);

    let logout = router
        .clone()
        .oneshot(
            Request::builder()
                .method("POST")
                .uri("/api/v1/session/logout")
                .header(header::AUTHORIZATION, format!("Bearer {token}"))
                .body(Body::empty())?,
        )
        .await?;
    assert_eq!(logout.status(), StatusCode::NO_CONTENT);
    let after = router
        .oneshot(
            Request::builder()
                .uri("/api/v1/session")
                .header(header::AUTHORIZATION, format!("Bearer {token}"))
                .body(Body::empty())?,
        )
        .await?;
    assert_eq!(
        after.status(),
        StatusCode::UNAUTHORIZED,
        "logout revokes the bearer session"
    );
    Ok(())
}
