use super::*;

fn former_names() -> [String; 2] {
    [["rak", "kio"].concat(), ["prose", "pect"].concat()]
}

fn assert_no_former_name(surface: &str, text: &str) {
    let lowercase = text.to_lowercase();
    for name in former_names() {
        assert!(
            !lowercase.contains(&name),
            "{surface} still mentions a former name"
        );
    }
}

#[sqlx::test(migrations = "../../migrations")]
async fn cors_allows_only_the_tidewell_site(pool: PgPool) -> anyhow::Result<()> {
    let mut config = test_config();
    config.cors_allowed_origin = "https://tidewell.example".to_owned();
    let router = app::build(&config, Store::from_pool(pool))?;
    let [first, second] = former_names();
    let former_sites = [
        format!("https://{first}.com"),
        format!("https://{second}.com"),
    ];
    let mut origins = vec![
        ("https://tidewell.example".to_owned(), true),
        (
            "https://tidewell.example.attacker.invalid".to_owned(),
            false,
        ),
        ("https://attacker.invalid".to_owned(), false),
    ];
    origins.extend(former_sites.into_iter().map(|site| (site, false)));
    for (origin, allowed) in origins {
        let response = router
            .clone()
            .oneshot(
                Request::builder()
                    .method("OPTIONS")
                    .uri("/api/v1/tasks")
                    .header(header::ORIGIN, &origin)
                    .header(header::ACCESS_CONTROL_REQUEST_METHOD, "POST")
                    .header(
                        header::ACCESS_CONTROL_REQUEST_HEADERS,
                        "content-type,x-csrf-token",
                    )
                    .body(Body::empty())?,
            )
            .await?;
        assert_eq!(response.status(), StatusCode::OK);
        assert_eq!(
            response
                .headers()
                .get(header::ACCESS_CONTROL_ALLOW_ORIGIN)
                .and_then(|value| value.to_str().ok()),
            allowed.then_some(origin.as_str())
        );
        if allowed {
            assert_eq!(
                response.headers()[header::ACCESS_CONTROL_ALLOW_CREDENTIALS],
                "true"
            );
        }
    }
    Ok(())
}

#[sqlx::test(migrations = "../../migrations")]
async fn api_surfaces_show_tidewell_and_no_former_name(pool: PgPool) -> anyhow::Result<()> {
    let store = Store::from_pool(pool);
    let owner = uuid::Uuid::now_v7();
    store.ensure_development_user(owner).await?;
    let mut config = test_config();
    config.admin_user_ids.insert(owner);
    let router = app::build(&config, store)?;

    let document = router
        .clone()
        .oneshot(
            Request::builder()
                .uri("/api-doc/openapi.json")
                .body(Body::empty())?,
        )
        .await?;
    assert_eq!(document.status(), StatusCode::OK);
    let document = String::from_utf8(
        to_bytes(document.into_body(), 4 * 1024 * 1024)
            .await?
            .to_vec(),
    )?;
    let parsed: serde_json::Value = serde_json::from_str(&document)?;
    assert_eq!(parsed["info"]["title"], "Tidewell API");
    assert_eq!(
        parsed["info"]["description"],
        "Personal productivity API for Tidewell"
    );
    assert_eq!(
        parsed["components"]["securitySchemes"]["session_cookie"]["name"],
        "tidewell_session"
    );
    assert_no_former_name("OpenAPI document", &document);

    let session = router
        .clone()
        .oneshot(
            Request::builder()
                .method("POST")
                .uri("/api/v1/development/session")
                .body(Body::empty())?,
        )
        .await?;
    assert_eq!(session.status(), StatusCode::OK);
    let set_cookie = session.headers()[header::SET_COOKIE].to_str()?.to_owned();
    assert!(set_cookie.starts_with("tidewell_session="));
    assert_no_former_name("session cookie", &set_cookie);

    let metrics = router
        .oneshot(
            Request::builder()
                .uri("/metrics")
                .header("x-tidewell-user-id", owner.to_string())
                .body(Body::empty())?,
        )
        .await?;
    assert_eq!(metrics.status(), StatusCode::OK);
    let metrics = String::from_utf8(
        to_bytes(metrics.into_body(), 4 * 1024 * 1024)
            .await?
            .to_vec(),
    )?;
    assert!(metrics.contains("tidewell_http_requests_total"));
    assert_no_former_name("metrics", &metrics);
    Ok(())
}

#[sqlx::test(migrations = "../../migrations")]
async fn cors_configuration_rejects_wildcards_and_non_origin_urls(
    pool: PgPool,
) -> anyhow::Result<()> {
    for origin in [
        "*",
        "https://*.tidewell.example",
        "https://tidewell.example/path",
        "https://user@tidewell.example",
        "https://tidewell.example?query=1",
        "https://tidewell.example,",
        "null",
    ] {
        let mut config = test_config();
        config.cors_allowed_origin = origin.to_owned();
        assert!(
            app::build(&config, Store::from_pool(pool.clone())).is_err(),
            "invalid origin must fail closed"
        );
    }
    Ok(())
}
