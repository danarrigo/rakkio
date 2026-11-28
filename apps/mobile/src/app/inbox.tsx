import { Stack } from 'expo-router'
import { FlatList, StyleSheet, View } from 'react-native'

import { CaptureButton } from '@/components/CaptureButton'
import { EmptyState, Loading } from '@/components/States'
import { TaskRow } from '@/components/TaskRow'
import { useColors } from '@/theme'
import { useTasks, useToggleTask } from '@/today/data'

export default function InboxScreen() {
  const colors = useColors()
  const tasks = useTasks()
  const toggle = useToggleTask()
  const inbox = (tasks.data ?? [])
    .filter((task) => !task.project_id && !task.parent_task_id && task.status !== 'completed')
    .sort((a, b) => a.position - b.position)

  return (
    <View style={[styles.screen, { backgroundColor: colors.surface }]}>
      <Stack.Screen options={{ title: 'Inbox' }} />
      <FlatList
        data={inbox}
        keyExtractor={(task) => task.id}
        contentContainerStyle={{ paddingBottom: 96 }}
        ListEmptyComponent={
          tasks.isPending ? (
            <Loading />
          ) : (
            <EmptyState title="Inbox zero" body="Captured tasks without a project land here." />
          )
        }
        renderItem={({ item }) => (
          <TaskRow
            task={item}
            onToggle={(task) => toggle.mutate(task)}
            meta={
              item.due_at
                ? `Due ${new Date(item.due_at).toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short' })}`
                : undefined
            }
          />
        )}
      />
      <CaptureButton />
    </View>
  )
}

const styles = StyleSheet.create({ screen: { flex: 1 } })
