import { useQueryClient } from '@tanstack/react-query'
import { router } from 'expo-router'
import { useEffect, useMemo, useState } from 'react'
import { Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

import { describeError, type Task } from '@/api/client'
import { CaptureButton } from '@/components/CaptureButton'
import { Icon } from '@/components/Icon'
import { TaskRow } from '@/components/TaskRow'
import { gutter, space, type, useColors } from '@/theme'
import {
  buildAgenda,
  localDateKey,
  useDailyPlan,
  useDayEvents,
  useTasks,
  useToggleTask,
  type AgendaItem,
} from '@/today/data'
import { computeTide } from '@/today/tide'
import { formatDuration, formatTime, TideChart } from '@/today/TideChart'

function useNow() {
  const [now, setNow] = useState(() => new Date())
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 60_000)
    return () => clearInterval(id)
  }, [])
  return now
}

/** Open and already past its due time: shown in the warn tone even while it is still today. */
function isLate(task: Task, now: Date) {
  return (
    task.status !== 'completed' && Boolean(task.due_at) && Date.parse(task.due_at!) < now.getTime()
  )
}

function dueLabel(task: Task) {
  if (!task.due_at) return undefined
  const due = new Date(task.due_at)
  const endOfDay = due.getHours() === 23 && due.getMinutes() === 59
  return endOfDay ? 'Today' : formatTime(due)
}

function overdueLabel(task: Task) {
  return new Date(task.due_at!).toLocaleDateString(undefined, {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
  })
}

export default function TodayScreen() {
  const colors = useColors()
  const insets = useSafeAreaInsets()
  const queryClient = useQueryClient()
  const now = useNow()
  const dayKey = now.toDateString()
  const today = useMemo(() => new Date(dayKey), [dayKey])
  const date = localDateKey(today)
  const tasks = useTasks()
  const plan = useDailyPlan(date)
  const events = useDayEvents(today)
  const toggle = useToggleTask()

  const agenda = useMemo(
    () => buildAgenda(today, now, tasks.data ?? [], events.data ?? []),
    [today, now, tasks.data, events.data],
  )
  const tide = useMemo(
    () => computeTide(today, agenda.bookings, now),
    [today, agenda.bookings, now],
  )
  const focus = plan.data?.focus_tasks ?? []
  const focusIds = new Set(focus.map((task) => task.id))
  const due = agenda.due.filter((task) => !focusIds.has(task.id))
  const overdue = agenda.overdue.filter((task) => !focusIds.has(task.id))
  const loading = tasks.isPending || plan.isPending || events.isPending
  const failure = tasks.error ?? plan.error ?? events.error
  const refreshing = tasks.isRefetching || plan.isRefetching || events.isRefetching

  const refresh = () => {
    void queryClient.invalidateQueries()
  }
  const onToggle = (task: Task) => toggle.mutate(task)

  return (
    <View style={[styles.screen, { backgroundColor: colors.surface }]}>
      <ScrollView
        contentContainerStyle={{ paddingBottom: 96 }}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={refresh}
            progressViewOffset={insets.top}
            colors={[colors.primary]}
          />
        }
      >
        <View
          style={[
            styles.shell,
            { backgroundColor: colors.shell, paddingTop: insets.top + space.sm },
          ]}
        >
          <View style={styles.titleRow}>
            <View>
              <Text accessibilityRole="header" style={[type.title, { color: colors.onShell }]}>
                Today
              </Text>
              <Text style={[type.supportStrong, { color: colors.tideLine }]}>
                {today.toLocaleDateString(undefined, {
                  weekday: 'long',
                  day: 'numeric',
                  month: 'long',
                })}
              </Text>
            </View>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Search"
              onPress={() => router.push('/search')}
              android_ripple={{ color: 'rgba(255,255,255,0.16)', borderless: true, radius: 24 }}
              style={styles.iconButton}
            >
              <Icon name="search" color={colors.onShell} />
            </Pressable>
          </View>
          <TideChart tide={tide} now={now} />
        </View>

        {failure && !tasks.data ? (
          <View style={styles.message}>
            <Text style={[type.body, { color: colors.onSurface }]}>{describeError(failure)}</Text>
            <Pressable onPress={refresh} style={styles.textButton} accessibilityRole="button">
              <Text style={[type.supportStrong, { color: colors.primary }]}>Try again</Text>
            </Pressable>
          </View>
        ) : loading ? (
          <View style={styles.message}>
            <Text style={[type.support, { color: colors.onSurfaceVariant }]}>
              Loading your day…
            </Text>
          </View>
        ) : (
          <>
            <Section
              title="Focus"
              detail={
                focus.length
                  ? `${focus.filter((t) => t.status === 'completed').length} of ${focus.length} done`
                  : undefined
              }
              action={{
                label: focus.length ? 'Change' : 'Choose',
                onPress: () => router.push('/focus'),
              }}
            >
              {focus.length ? (
                focus.map((task) => (
                  <TaskRow
                    key={task.id}
                    task={task}
                    onToggle={onToggle}
                    trailing={dueLabel(task)}
                    trailingTone={isLate(task, now) ? 'warn' : 'plain'}
                  />
                ))
              ) : (
                <Empty text="Pick up to three tasks that would make today count." />
              )}
            </Section>

            <Section
              title="Next"
              detail={agenda.next.length ? `${agenda.next.length} left` : undefined}
            >
              {agenda.next.length ? (
                agenda.next.map((item) => (
                  <AgendaRow key={item.id} item={item} now={now} onToggle={onToggle} />
                ))
              ) : (
                <Empty text="Nothing else is booked today." />
              )}
            </Section>

            {due.length ? (
              <Section title="Due today">
                {due.map((task) => (
                  <TaskRow
                    key={task.id}
                    task={task}
                    onToggle={onToggle}
                    trailing={dueLabel(task)}
                    trailingTone={isLate(task, now) ? 'warn' : 'plain'}
                  />
                ))}
              </Section>
            ) : null}

            {overdue.length ? (
              <Section title="Overdue" detail={String(overdue.length)}>
                {overdue.map((task) => (
                  <TaskRow
                    key={task.id}
                    task={task}
                    onToggle={onToggle}
                    trailing={overdueLabel(task)}
                    trailingTone="warn"
                  />
                ))}
              </Section>
            ) : null}
          </>
        )}
      </ScrollView>
      <CaptureButton />
    </View>
  )
}

function Section({
  title,
  detail,
  action,
  children,
}: {
  title: string
  detail?: string
  action?: { label: string; onPress: () => void }
  children: React.ReactNode
}) {
  const colors = useColors()
  return (
    <View style={styles.section}>
      <View style={styles.sectionHead}>
        <Text accessibilityRole="header" style={[type.label, { color: colors.onSurfaceVariant }]}>
          {title}
          {detail ? <Text style={{ fontWeight: '400' }}>{`  ·  ${detail}`}</Text> : null}
        </Text>
        {action ? (
          <Pressable
            onPress={action.onPress}
            accessibilityRole="button"
            style={styles.textButton}
            hitSlop={8}
          >
            <Text style={[type.supportStrong, { color: colors.primary }]}>{action.label}</Text>
          </Pressable>
        ) : null}
      </View>
      {children}
    </View>
  )
}

function Empty({ text }: { text: string }) {
  const colors = useColors()
  return (
    <Text
      style={[
        type.support,
        styles.empty,
        { color: colors.onSurfaceVariant, borderBottomColor: colors.outline },
      ]}
    >
      {text}
    </Text>
  )
}

function AgendaRow({
  item,
  now,
  onToggle,
}: {
  item: AgendaItem
  now: Date
  onToggle: (task: Task) => void
}) {
  const colors = useColors()
  const minutes = (item.end.getTime() - item.start.getTime()) / 60000
  const live = item.start <= now && item.end > now
  if (item.kind === 'task') {
    return (
      <TaskRow
        task={item.task}
        onToggle={onToggle}
        meta={`${formatTime(item.start)} · scheduled · ${formatDuration(minutes)}`}
        trailing={live ? 'Now' : undefined}
      />
    )
  }
  const event = item.event
  return (
    <Pressable
      onPress={() => router.push({ pathname: '/event/[id]', params: { id: event.id } })}
      android_ripple={{ color: colors.surfaceContainerHigh }}
      style={[styles.eventRow, { borderBottomColor: colors.outline }]}
      accessibilityRole="button"
    >
      <Text style={[type.time, styles.eventTime, { color: live ? colors.buoy : colors.primary }]}>
        {live ? 'Now' : formatTime(item.start)}
      </Text>
      <View style={{ flex: 1, gap: 2 }}>
        <Text numberOfLines={2} style={[type.body, { color: colors.onSurface }]}>
          {event.title}
        </Text>
        <Text numberOfLines={1} style={[type.support, { color: colors.onSurfaceVariant }]}>
          {[`until ${formatTime(item.end)}`, event.location].filter(Boolean).join(' · ')}
        </Text>
      </View>
    </Pressable>
  )
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  shell: { paddingHorizontal: gutter, paddingBottom: space.sm },
  titleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    minHeight: 56,
    marginBottom: space.md,
  },
  iconButton: {
    width: 48,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: -12,
  },
  section: { marginTop: space.xl },
  sectionHead: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: gutter,
    minHeight: 32,
  },
  textButton: { minHeight: 48, justifyContent: 'center', paddingHorizontal: space.xs },
  empty: {
    paddingHorizontal: gutter,
    paddingVertical: space.lg,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  message: { padding: gutter, gap: space.sm },
  // The time column shares the checkbox column, so every title starts on one line.
  eventRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.xs,
    minHeight: 60,
    paddingVertical: space.sm,
    paddingLeft: gutter - 12,
    paddingRight: gutter,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  eventTime: { width: 48, textAlign: 'center' },
})
