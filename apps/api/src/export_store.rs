use axum::body::Bytes;
use futures_util::{Stream, TryStreamExt};
use serde::Serialize;
use uuid::Uuid;

use crate::{
    error::{AppError, AppResult},
    models::{Calendar, CalendarEvent, FileRecord, Note, Project, Task, UserProfile},
    store::Store,
};

impl Store {
    pub async fn export_json(&self, user_id: Uuid) -> AppResult<Vec<u8>> {
        self.export_json_stream(user_id)
            .await?
            .map_ok(|bytes| bytes.to_vec())
            .try_concat()
            .await
    }

    // Shared definitions can span many group budgets. Stream bounded pages rather
    // than buffering all authorized groups into one potentially huge allocation.
    pub async fn export_json_stream(
        &self,
        user_id: Uuid,
    ) -> AppResult<impl Stream<Item = AppResult<Bytes>> + Send + 'static + use<>> {
        let bundle = self.export_bundle(user_id).await?;
        let mut prefix = serde_json::to_vec_pretty(&bundle).map_err(|_| export_error())?;
        prefix.pop(); // serde_json emits a complete object ending with '}'.
        prefix.extend_from_slice(b",\"group_assignments\":[");
        let state = JsonExportState {
            store: self.clone(),
            user: user_id,
            prefix: Some(prefix),
            cursor: None,
            first: true,
            finished: false,
            events: false,
            deadline: std::time::Instant::now() + std::time::Duration::from_secs(120),
        };
        Ok(futures_util::stream::try_unfold(
            state,
            |mut state| async move {
                if state.finished {
                    return Ok(None);
                }
                if std::time::Instant::now() > state.deadline {
                    return Err(export_error());
                }
                if let Some(prefix) = state.prefix.take() {
                    return Ok(Some((Bytes::from(prefix), state)));
                }
                let rows = if state.events {
                    state
                        .store
                        .group_event_export_page(state.user, state.cursor)
                        .await?
                } else {
                    state
                        .store
                        .group_assignment_export_page(state.user, state.cursor)
                        .await?
                };
                if rows.is_empty() {
                    if !state.events {
                        state.events = true;
                        state.first = true;
                        state.cursor = None;
                        return Ok(Some((Bytes::from_static(b"],\"group_events\":["), state)));
                    }
                    state.finished = true;
                    return Ok(Some((Bytes::from_static(b"]}"), state)));
                }
                state.cursor = rows.last().map(|row| row.id);
                let mut bytes = Vec::new();
                for row in rows {
                    if !state.first {
                        bytes.push(b',');
                    }
                    state.first = false;
                    serde_json::to_writer(&mut bytes, &row.value).map_err(|_| export_error())?;
                }
                Ok(Some((Bytes::from(bytes), state)))
            },
        ))
    }

    pub async fn export_tasks_csv(&self, user_id: Uuid) -> AppResult<Vec<u8>> {
        let tasks = self.export_tasks(user_id).await?;
        let mut csv = String::from(
            "id,project_id,parent_task_id,title,description,due_at,scheduled_start,scheduled_end,status,priority,recurrence,labels,completed_at,created_at,updated_at\r\n",
        );
        for task in tasks {
            let fields = [
                task.id.to_string(),
                task.project_id.map(|id| id.to_string()).unwrap_or_default(),
                task.parent_task_id
                    .map(|id| id.to_string())
                    .unwrap_or_default(),
                task.title,
                task.description,
                optional_display(task.due_at),
                optional_display(task.scheduled_start),
                optional_display(task.scheduled_end),
                format!("{:?}", task.status).to_lowercase(),
                format!("{:?}", task.priority).to_lowercase(),
                format!("{:?}", task.recurrence).to_lowercase(),
                task.labels.join(";"),
                optional_display(task.completed_at),
                task.created_at.to_rfc3339(),
                task.updated_at.to_rfc3339(),
            ];
            csv.push_str(
                &fields
                    .into_iter()
                    .map(|field| csv_field(&field))
                    .collect::<Vec<_>>()
                    .join(","),
            );
            csv.push_str("\r\n");
        }
        Ok(csv.into_bytes())
    }

    pub async fn export_notes_markdown(&self, user_id: Uuid) -> AppResult<Vec<u8>> {
        let notes = sqlx::query_as::<_, Note>(
            r#"
            SELECT id, project_id, task_id, event_id, title, markdown,
                   created_at, updated_at, version
            FROM notes WHERE user_id = $1 ORDER BY created_at, id
            "#,
        )
        .bind(user_id)
        .fetch_all(&self.pool)
        .await?;
        let mut markdown = String::from("# Tidewell notes\n\n");
        for note in notes {
            markdown.push_str(&format!(
                "## {}\n\n{}\n\n---\n\n",
                note.title, note.markdown
            ));
        }
        Ok(markdown.into_bytes())
    }

    pub async fn export_calendars_ics(&self, user_id: Uuid) -> AppResult<Vec<u8>> {
        let events = sqlx::query_as::<_, CalendarEvent>(
            r#"
            SELECT id, calendar_id, linked_task_id, title, description, starts_at, ends_at,
                   all_day, timezone, location, attendees, recurrence, recurrence_until,
                   created_at, updated_at, version
            FROM calendar_events WHERE user_id = $1 ORDER BY starts_at, id
            "#,
        )
        .bind(user_id)
        .fetch_all(&self.pool)
        .await?;
        let mut ics = String::from(
            "BEGIN:VCALENDAR\r\nVERSION:2.0\r\nPRODID:-//tidewell//EN\r\nCALSCALE:GREGORIAN\r\n",
        );
        for event in events {
            ics.push_str("BEGIN:VEVENT\r\n");
            ics.push_str(&format!("UID:{}@tidewell\r\n", event.id));
            ics.push_str(&format!("DTSTAMP:{}\r\n", ics_time(event.updated_at)));
            ics.push_str(&format!("DTSTART:{}\r\n", ics_time(event.starts_at)));
            ics.push_str(&format!("DTEND:{}\r\n", ics_time(event.ends_at)));
            ics.push_str(&format!("SUMMARY:{}\r\n", ics_escape(&event.title)));
            if !event.description.is_empty() {
                ics.push_str(&format!(
                    "DESCRIPTION:{}\r\n",
                    ics_escape(&event.description)
                ));
            }
            if !event.location.is_empty() {
                ics.push_str(&format!("LOCATION:{}\r\n", ics_escape(&event.location)));
            }
            let frequency = format!("{:?}", event.recurrence).to_uppercase();
            if frequency != "NONE" {
                ics.push_str(&format!("RRULE:FREQ={frequency}"));
                if let Some(until) = event.recurrence_until {
                    ics.push_str(&format!(";UNTIL={}", ics_time(until)));
                }
                ics.push_str("\r\n");
            }
            ics.push_str("END:VEVENT\r\n");
        }
        ics.push_str("END:VCALENDAR\r\n");
        Ok(ics.into_bytes())
    }

    pub async fn delete_account(&self, user_id: Uuid, confirmation: &str) -> AppResult<()> {
        if confirmation != "DELETE" {
            return Err(AppError::Validation(
                "account deletion confirmation must equal DELETE".to_owned(),
            ));
        }
        self.prepare_account_deletion(user_id).await?;
        let mut tx = self.pool.begin().await?;
        sqlx::query_scalar::<_, Uuid>("SELECT id FROM users WHERE id=$1 FOR UPDATE")
            .bind(user_id)
            .fetch_optional(&mut *tx)
            .await?
            .ok_or(AppError::Unauthorized)?;
        sqlx::query_scalar::<_,Uuid>("SELECT g.id FROM groups g JOIN group_memberships m ON m.group_id=g.id WHERE m.user_id=$1 ORDER BY g.id FOR UPDATE OF g")
            .bind(user_id).fetch_all(&mut *tx).await?;
        sqlx::query("UPDATE group_invitations SET revoked_at=NOW(),version=version+1 WHERE issuer_id=$1 AND revoked_at IS NULL")
            .bind(user_id).execute(&mut *tx).await?;
        let uploading:bool=sqlx::query_scalar("SELECT EXISTS(SELECT 1 FROM pending_file_uploads p JOIN files f ON f.id=p.file_id WHERE f.user_id=$1)").bind(user_id).fetch_one(&mut *tx).await?;
        if uploading {
            return Err(AppError::Conflict(
                "An upload is still pending. Retry account erasure after cleanup.".into(),
            ));
        }
        let result = sqlx::query("DELETE FROM users WHERE id = $1")
            .bind(user_id)
            .execute(&mut *tx)
            .await?;
        tx.commit().await?;
        if result.rows_affected() == 0 {
            return Err(AppError::Unauthorized);
        }
        Ok(())
    }

    /// Run before any provider revocation or object deletion. Group admissions
    /// remain blocked if external cleanup fails; retrying deletion is safe.
    pub async fn prepare_account_deletion(&self, user_id: Uuid) -> AppResult<()> {
        let mut tx = self.pool.begin().await?;
        sqlx::query_scalar::<_, Uuid>("SELECT id FROM users WHERE id=$1 FOR UPDATE")
            .bind(user_id)
            .fetch_optional(&mut *tx)
            .await?
            .ok_or(AppError::Unauthorized)?;
        sqlx::query_scalar::<_,Uuid>("SELECT g.id FROM groups g JOIN group_memberships m ON m.group_id=g.id WHERE m.user_id=$1 ORDER BY g.id FOR UPDATE OF g")
            .bind(user_id).fetch_all(&mut *tx).await?;
        sqlx::query("DELETE FROM groups WHERE owner_id=$1 AND undo_until<=NOW()")
            .bind(user_id)
            .execute(&mut *tx)
            .await?;
        let owns: bool =
            sqlx::query_scalar("SELECT EXISTS(SELECT 1 FROM groups WHERE owner_id=$1)")
                .bind(user_id)
                .fetch_one(&mut *tx)
                .await?;
        if owns {
            return Err(AppError::Conflict("Transfer ownership or delete your owned groups first. Wait for the 60-second group Undo window to expire before deleting your account.".into()));
        }
        sqlx::query("UPDATE users SET group_admission_blocked=TRUE WHERE id=$1")
            .bind(user_id)
            .execute(&mut *tx)
            .await?;
        let uploading:bool=sqlx::query_scalar("SELECT EXISTS(SELECT 1 FROM pending_file_uploads p JOIN files f ON f.id=p.file_id WHERE f.user_id=$1)").bind(user_id).fetch_one(&mut *tx).await?;
        // Persist the admission barrier even when an active/uncertain upload
        // prevents erasure, so retry cannot race another newly reserved write.
        tx.commit().await?;
        if uploading {
            return Err(AppError::Conflict(
                "An upload is still pending. Retry account erasure after cleanup.".into(),
            ));
        }
        Ok(())
    }

    async fn export_bundle(&self, user_id: Uuid) -> AppResult<AccountExport> {
        let user = self.user_profile(user_id).await?;
        let projects = sqlx::query_as::<_, Project>(
            r#"
            SELECT p.id, p.name, p.outcome, p.target_date, p.status,
                   COUNT(t.id)::BIGINT AS total_tasks,
                   COUNT(t.id) FILTER (WHERE t.status = 'completed')::BIGINT AS completed_tasks,
                   p.created_at, p.updated_at, p.version
            FROM projects p
            LEFT JOIN tasks t ON t.project_id = p.id AND t.user_id = p.user_id
            WHERE p.user_id = $1 GROUP BY p.id ORDER BY p.created_at, p.id
            "#,
        )
        .bind(user_id)
        .fetch_all(&self.pool)
        .await?;
        let tasks = self.export_tasks(user_id).await?;
        let notes = self.list_notes(user_id).await?.items;
        let calendars = sqlx::query_as::<_, Calendar>(
            r#"
            SELECT id, name, color, source, external_id, selected, is_default,
                   created_at, updated_at, version
            FROM calendars WHERE user_id = $1 ORDER BY created_at, id
            "#,
        )
        .bind(user_id)
        .fetch_all(&self.pool)
        .await?;
        let events = sqlx::query_as::<_, CalendarEvent>(
            r#"
            SELECT id, calendar_id, linked_task_id, title, description, starts_at, ends_at,
                   all_day, timezone, location, attendees, recurrence, recurrence_until,
                   created_at, updated_at, version
            FROM calendar_events WHERE user_id = $1 ORDER BY starts_at, id
            "#,
        )
        .bind(user_id)
        .fetch_all(&self.pool)
        .await?;
        let files = sqlx::query_as::<_, FileRecord>(
            r#"
            SELECT id, project_id, task_id, note_id, event_id, filename,
                   content_type, byte_size, created_at
            FROM files WHERE user_id = $1 AND NOT EXISTS(SELECT 1 FROM pending_file_uploads p WHERE p.file_id=files.id) ORDER BY created_at, id
            "#,
        )
        .bind(user_id)
        .fetch_all(&self.pool)
        .await?;
        let saved_task_views = self.saved_task_views(user_id).await?;
        let recurrence_templates = self.recurrence_templates(user_id).await?;
        let discord_connection = sqlx::query_scalar::<_, serde_json::Value>("SELECT jsonb_build_object('discord_user_id',discord_user_id,'username',username,'timezone',timezone,'consent_version',consent_version,'connected_at',connected_at) FROM discord_connections WHERE user_id=$1")
            .bind(user_id).fetch_optional(&self.pool).await?;
        let group_membership_notices=sqlx::query_scalar::<_,serde_json::Value>("SELECT jsonb_build_object('membership_id',id,'group_id',group_id,'state',state,'joined_at',joined_at,'roster_notice_version',roster_notice_version,'share_progress',share_progress,'progress_notice_version',progress_notice_version,'progress_shared_at',progress_shared_at,'discord_enabled',discord_enabled) FROM group_memberships WHERE user_id=$1 ORDER BY group_id")
            .bind(user_id).fetch_all(&self.pool).await?;
        let group_assignment_progress=sqlx::query_scalar::<_,serde_json::Value>("SELECT to_jsonb(p)-'membership_state' FROM group_assignment_progress p JOIN groups g ON g.id=p.group_id WHERE p.user_id=$1 AND g.deleted_at IS NULL ORDER BY p.group_id,p.assignment_id")
            .bind(user_id).fetch_all(&self.pool).await?;
        Ok(AccountExport {
            group_assignment_progress,
            group_membership_notices,
            groups: self.list_groups(user_id).await?,
            handle: self.own_handle(user_id).await?.handle,
            discord_connection,
            recurrence_templates,
            saved_task_views,
            user,
            projects,
            tasks,
            notes,
            calendars,
            events,
            files,
        })
    }

    async fn export_tasks(&self, user_id: Uuid) -> AppResult<Vec<Task>> {
        sqlx::query_as::<_, Task>(
            r#"
            SELECT id, project_id, parent_task_id, title, description, due_at,
                   scheduled_start, scheduled_end, status, priority, recurrence, labels,
                   remind_at, position, completed_at, created_at, updated_at, version
            FROM tasks WHERE user_id = $1 ORDER BY created_at, id
            "#,
        )
        .bind(user_id)
        .fetch_all(&self.pool)
        .await
        .map_err(AppError::from)
    }
}

fn export_error() -> AppError {
    AppError::InvalidRequest {
        status: axum::http::StatusCode::INTERNAL_SERVER_ERROR,
        message: "Could not finish the account export. Please download it again.".into(),
    }
}
#[derive(sqlx::FromRow)]
pub(crate) struct GroupExportRow {
    pub(crate) id: Uuid,
    pub(crate) value: serde_json::Value,
}
struct JsonExportState {
    store: Store,
    user: Uuid,
    prefix: Option<Vec<u8>>,
    cursor: Option<Uuid>,
    first: bool,
    finished: bool,
    events: bool,
    deadline: std::time::Instant,
}
#[derive(Serialize)]
struct AccountExport {
    group_assignment_progress: Vec<serde_json::Value>,
    group_membership_notices: Vec<serde_json::Value>,
    groups: Vec<crate::groups::GroupSummary>,
    handle: Option<String>,
    discord_connection: Option<serde_json::Value>,
    recurrence_templates: Vec<crate::task_recurrence::RecurrenceTemplateExport>,
    saved_task_views: Vec<crate::saved_views::SavedTaskView>,
    user: UserProfile,
    projects: Vec<Project>,
    tasks: Vec<Task>,
    notes: Vec<Note>,
    calendars: Vec<Calendar>,
    events: Vec<CalendarEvent>,
    files: Vec<FileRecord>,
}

fn optional_display<T: ToString>(value: Option<T>) -> String {
    value.map(|value| value.to_string()).unwrap_or_default()
}

fn csv_field(value: &str) -> String {
    // CSV quoting alone does not stop spreadsheet evaluation. Neutralize the
    // exported cell, never the canonical task, including hidden prefixes.
    let trimmed =
        value.trim_start_matches(|c: char| c.is_whitespace() || c.is_control() || c == '\u{feff}');
    let unsafe_cell = value.starts_with(['\t', '\r', '\n'])
        || trimmed.starts_with(['=', '+', '-', '@', '＝', '＋', '－', '＠']);
    let value = if unsafe_cell {
        format!("'{value}")
    } else {
        value.to_owned()
    };
    if unsafe_cell || value.contains([',', '"', '\r', '\n']) {
        format!("\"{}\"", value.replace('"', "\"\""))
    } else {
        value
    }
}

fn ics_time(value: chrono::DateTime<chrono::Utc>) -> String {
    value.format("%Y%m%dT%H%M%SZ").to_string()
}

fn ics_escape(value: &str) -> String {
    value
        .replace('\\', "\\\\")
        .replace('\n', "\\n")
        .replace(',', "\\,")
        .replace(';', "\\;")
}

#[cfg(test)]
mod security_tests {
    use super::csv_field;

    #[test]
    fn csv_guards_formulas_control_prefixes_and_delimiters() {
        for value in [
            "=1+1",
            "+1",
            "-1",
            "@SUM(1,2)",
            "\ttext",
            "\rtext",
            "\ntext",
            "  =1+1",
            "\u{feff}=1",
            "\0=1",
            "＝1",
            "＋1",
            "－1",
            "＠SUM(1,2)",
        ] {
            assert!(csv_field(value).starts_with("\"'"));
        }
        for value in ["", "text", "42", "  text", "person@example.test", "'=1"] {
            assert_eq!(csv_field(value), value);
        }
        assert_eq!(csv_field("a,\"b\"\r\nc"), "\"a,\"\"b\"\"\r\nc\"");
    }
}
