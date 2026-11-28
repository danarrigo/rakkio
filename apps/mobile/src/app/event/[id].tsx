import { useQueryClient } from '@tanstack/react-query'
import { Stack, useLocalSearchParams } from 'expo-router'
import { ScrollView, StyleSheet, Text, View } from 'react-native'

import type { CalendarEvent } from '@/api/client'
import { ListRow } from '@/components/ListRow'
import { EmptyState } from '@/components/States'
import { gutter, space, type, useColors } from '@/theme'
import { formatTime } from '@/today/TideChart'

export default function EventScreen() {
  const { id } = useLocalSearchParams<{ id: string }>()
  const colors = useColors()
  const queryClient = useQueryClient()
  const event = queryClient
    .getQueriesData<CalendarEvent[]>({ queryKey: ['events'] })
    .flatMap(([, events]) => events ?? [])
    .find((item) => item.id === id)

  if (!event)
    return <EmptyState title="Event not found" body="It may have moved or been deleted." />

  const start = new Date(event.starts_at)
  const end = new Date(event.ends_at)
  const day = start.toLocaleDateString(undefined, {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  })
  return (
    <View style={[styles.screen, { backgroundColor: colors.surface }]}>
      <Stack.Screen options={{ title: '' }} />
      <ScrollView contentContainerStyle={{ paddingBottom: space.xxl }}>
        <Text style={[type.title, styles.title, { color: colors.onSurface }]}>{event.title}</Text>
        <ListRow
          icon="schedule"
          title={event.all_day ? day : `${formatTime(start)} – ${formatTime(end)}`}
          meta={event.all_day ? 'All day' : day}
        />
        {event.location ? <ListRow icon="location_on" title={event.location} /> : null}
        {event.recurrence !== 'none' ? (
          <ListRow icon="repeat" title={`Repeats ${event.recurrence}`} />
        ) : null}
        {event.attendees.length ? (
          <ListRow icon="group" title={event.attendees.join(', ')} />
        ) : null}
        {event.description ? (
          <Text style={[type.body, styles.description, { color: colors.onSurface }]}>
            {event.description}
          </Text>
        ) : null}
      </ScrollView>
    </View>
  )
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  title: { paddingHorizontal: gutter, paddingTop: space.sm, paddingBottom: space.lg },
  description: { paddingHorizontal: gutter, paddingTop: space.lg },
})
