import createClient from 'openapi-fetch'

import type { components, paths } from './schema'

type Schemas = components['schemas']
export type Task = Schemas['Task']
export type CalendarEvent = Schemas['CalendarEvent']
export type DailyPlan = Schemas['DailyPlan']
export type Project = Schemas['Project']
export type UserProfile = Schemas['UserProfile']
export type CreateTaskRequest = Schemas['CreateTaskRequest']
export type UpdateTaskRequest = Schemas['UpdateTaskRequest']

export const API_URL = (process.env.EXPO_PUBLIC_API_URL ?? 'https://api.tidewell.example').replace(
  /\/+$/,
  '',
)
// Local development only: the API accepts this header when insecure dev auth is on.
const DEV_USER_ID = __DEV__ ? process.env.EXPO_PUBLIC_DEV_USER_ID : undefined

let bearer: string | null = null
let onUnauthorized: (() => void) | null = null

export function setSessionToken(token: string | null) {
  bearer = token
}

export function setUnauthorizedHandler(handler: (() => void) | null) {
  onUnauthorized = handler
}

export const usesDevelopmentUser = Boolean(DEV_USER_ID)

export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly code: string,
  ) {
    super(message)
    this.name = 'ApiError'
  }
}

export const client = createClient<paths>({ baseUrl: API_URL })

client.use({
  onRequest({ request }) {
    if (bearer) request.headers.set('Authorization', `Bearer ${bearer}`)
    else if (DEV_USER_ID) request.headers.set('x-tidewell-user-id', DEV_USER_ID)
    return request
  },
  onResponse({ response }) {
    // Return nothing: openapi-fetch only accepts a returned Response that passes
    // its instanceof check, which React Native's fetch polyfill does not.
    if (response.status === 401 && bearer) onUnauthorized?.()
  },
})

type Result<T> = { data?: T; error?: unknown; response: Response }

export function unwrap<T>({ data, error, response }: Result<T>): T {
  if (response.ok) return data as T
  const envelope = error as { error?: { code?: string; message?: string } } | undefined
  throw new ApiError(
    envelope?.error?.message ?? `Request failed (${response.status})`,
    response.status,
    envelope?.error?.code ?? 'unknown',
  )
}

export function describeError(cause: unknown) {
  if (cause instanceof ApiError) {
    if (cause.status === 409) return 'This changed somewhere else. Showing the latest version.'
    return cause.message
  }
  return "Couldn't reach Tidewell. Check your connection and try again."
}

export async function listAllTasks(): Promise<Task[]> {
  const tasks: Task[] = []
  let cursor: string | undefined
  for (let page = 0; page < 50; page++) {
    const result = unwrap(
      await client.GET('/api/v1/tasks', { params: { query: { cursor, limit: 100 } } }),
    )
    tasks.push(...result.items)
    cursor = result.next_cursor ?? undefined
    if (!cursor) break
  }
  return tasks
}

export function toUpdate(task: Task, changes: Partial<UpdateTaskRequest> = {}): UpdateTaskRequest {
  return {
    title: task.title,
    description: task.description,
    status: task.status,
    priority: task.priority,
    due_at: task.due_at ?? null,
    remind_at: task.remind_at ?? null,
    scheduled_start: task.scheduled_start ?? null,
    scheduled_end: task.scheduled_end ?? null,
    project_id: task.project_id ?? null,
    parent_task_id: task.parent_task_id ?? null,
    labels: task.labels,
    recurrence: task.recurrence,
    expected_version: task.version,
    ...changes,
  }
}

export async function updateTask(task: Task, changes: Partial<UpdateTaskRequest>) {
  return unwrap(
    await client.PUT('/api/v1/tasks/{task_id}', {
      params: { path: { task_id: task.id } },
      body: toUpdate(task, changes),
    }),
  )
}
