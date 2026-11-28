import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'

import {
  client,
  listAllTasks,
  unwrap,
  updateTask,
  type CalendarEvent,
  type Task,
} from '@/api/client'
import type { Booking } from './tide'

export function localDateKey(date: Date) {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

function dayBounds(day: Date) {
  const start = new Date(day)
  start.setHours(0, 0, 0, 0)
  const end = new Date(start)
  end.setDate(end.getDate() + 1)
  return { start, end }
}

export const keys = {
  tasks: ['tasks'] as const,
  plan: (date: string) => ['daily-plan', date] as const,
  events: (date: string) => ['events', date] as const,
}

export function useTasks() {
  return useQuery({ queryKey: keys.tasks, queryFn: listAllTasks })
}

export function useDailyPlan(date: string) {
  return useQuery({
    queryKey: keys.plan(date),
    queryFn: async () =>
      unwrap(await client.GET('/api/v1/daily-plans/{date}', { params: { path: { date } } })),
  })
}

export function useDayEvents(day: Date) {
  const date = localDateKey(day)
  return useQuery({
    queryKey: keys.events(date),
    queryFn: async () => {
      const { start, end } = dayBounds(day)
      return unwrap(
        await client.GET('/api/v1/events', {
          params: {
            query: { starts_before: end.toISOString(), ends_after: start.toISOString() },
          },
        }),
      ).items
    },
  })
}

export interface Agenda {
  next: AgendaItem[]
  due: Task[]
  overdue: Task[]
  bookings: Booking[]
}

export type AgendaItem =
  | { kind: 'event'; id: string; start: Date; end: Date; event: CalendarEvent }
  | { kind: 'task'; id: string; start: Date; end: Date; task: Task }

export function buildAgenda(day: Date, now: Date, tasks: Task[], events: CalendarEvent[]): Agenda {
  const { start, end } = dayBounds(day)
  const open = tasks.filter((task) => task.status !== 'completed' && !task.parent_task_id)
  const items: AgendaItem[] = []
  const scheduled = new Set(
    tasks.filter((task) => task.scheduled_start && task.scheduled_end).map((task) => task.id),
  )
  for (const event of events) {
    // A scheduled task is mirrored as an event; it is shown once, as the task.
    if (event.all_day || (event.linked_task_id && scheduled.has(event.linked_task_id))) continue
    items.push({
      kind: 'event',
      id: `event:${event.id}`,
      start: new Date(event.starts_at),
      end: new Date(event.ends_at),
      event,
    })
  }
  for (const task of tasks) {
    if (!task.scheduled_start || !task.scheduled_end) continue
    const from = new Date(task.scheduled_start)
    const to = new Date(task.scheduled_end)
    if (to <= start || from >= end) continue
    items.push({ kind: 'task', id: `task:${task.id}`, start: from, end: to, task })
  }
  items.sort((a, b) => a.start.getTime() - b.start.getTime())
  const bookings = items.map((item) => ({
    start: item.start,
    end: item.end,
    title: item.kind === 'event' ? item.event.title : item.task.title,
  }))
  // Completed work stays visible, struck through, for the rest of its day.
  const due = tasks
    .filter((task) => !task.parent_task_id)
    .filter((task) => task.due_at && new Date(task.due_at) >= start && new Date(task.due_at) < end)
    .sort((a, b) => Date.parse(a.due_at!) - Date.parse(b.due_at!))
  const overdue = open
    .filter((task) => task.due_at && new Date(task.due_at) < start)
    .sort((a, b) => Date.parse(a.due_at!) - Date.parse(b.due_at!))
  return {
    next: items.filter(
      (item) => item.end > now && !(item.kind === 'task' && item.task.status === 'completed'),
    ),
    due,
    overdue,
    bookings,
  }
}

/** Complete or reopen a task, reflecting it immediately and rolling back on failure. */
export function useToggleTask() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (task: Task) =>
      updateTask(task, { status: task.status === 'completed' ? 'todo' : 'completed' }),
    onMutate: async (task) => {
      await queryClient.cancelQueries({ queryKey: keys.tasks })
      const previous = queryClient.getQueryData<Task[]>(keys.tasks)
      const flip = (t: Task): Task =>
        t.id === task.id
          ? {
              ...t,
              status: t.status === 'completed' ? 'todo' : 'completed',
              completed_at: t.status === 'completed' ? null : new Date().toISOString(),
            }
          : t
      queryClient.setQueryData<Task[]>(keys.tasks, (tasks) => tasks?.map(flip))
      queryClient.setQueriesData<{ date: string; focus_tasks: Task[] }>(
        { queryKey: ['daily-plan'] },
        (plan) => plan && { ...plan, focus_tasks: plan.focus_tasks.map(flip) },
      )
      return { previous }
    },
    onError: (_error, _task, context) => {
      if (context?.previous) queryClient.setQueryData(keys.tasks, context.previous)
    },
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: keys.tasks })
      void queryClient.invalidateQueries({ queryKey: ['daily-plan'] })
    },
  })
}
