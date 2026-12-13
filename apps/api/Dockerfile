FROM rust:1.94-slim-bookworm AS builder

WORKDIR /workspace
COPY Cargo.toml Cargo.lock ./
COPY apps/api/Cargo.toml apps/api/Cargo.toml
COPY apps/api/src apps/api/src
COPY migrations migrations

RUN cargo build --locked --release -p tidewell-api --bin tidewell-api --bin worker

FROM debian:bookworm-slim AS runtime

RUN apt-get update \
    && apt-get install --yes --no-install-recommends ca-certificates curl \
    && rm -rf /var/lib/apt/lists/* \
    && groupadd --system tidewell \
    && useradd --system --gid tidewell --home-dir /nonexistent tidewell \
    && install -d -m 0700 -o tidewell -g tidewell /data/files

COPY --from=builder /workspace/target/release/tidewell-api /usr/local/bin/tidewell-api
COPY --from=builder /workspace/target/release/worker /usr/local/bin/tidewell-worker

USER tidewell
EXPOSE 3000
CMD ["tidewell-api"]
