import { DateTimePickerAndroid } from '@react-native-community/datetimepicker'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { router, Stack, useLocalSearchParams } from 'expo-router'
import { useState } from 'react'
import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native'

import { client, describeError, unwrap, updateTask, type Task } from '@/api/client'
import { Icon } from '@/components/Icon'
import { SectionLabel } from '@/components/ListRow'
import { EmptyState } from '@/components/States'
import { useProjects } from '@/projects/data'
import { gutter, space, type, useColors } from '@/theme'
import { keys, useTasks } from '@/today/data'
import { formatTime } from '@/today/TideChart'

const PRIORITIES: { value: Task['priority']; label: string }[] = [
  { value: 'low', label: 'Low' },
  { value: 'medium', label: 'Medium' },
  { value: 'high', label: 'High' },
  { value: 'urgent', label: 'Urgent' },
]

function endOfDay(offsetDays: number) {
  const day = new Date()
  day.setDate(day.getDate() + offsetDays)
  day.setHours(23, 59, 0, 0)
  return day.toISOString()
}

function sameDay(a: string | null | undefined, b: string) {
  return Boolean(a) && new Date(a!).toDateString() === new Date(b).toDateString()
}

export default function TaskScreen() {
  const { id } = useLocalSearchParams<{ id: string }>()
  const colors = useColors()
  const queryClient = useQueryClient()
  const tasks = useTasks()
  const projects = useProjects()
  const task = tasks.data?.find((item) => item.id === id)
  const [titleDraft, setTitle] = useState<string | null>(null)
  const [descriptionDraft, setDescription] = useState<string | null>(null)
  const title = titleDraft ?? task?.title ?? ''
  const description = descriptionDraft ?? task?.description ?? ''

  const save = useMutation({
    mutationFn: (changes: Partial<Task>) => updateTask(task!, changes),
    onSuccess: (updated) => {
      queryClient.setQueryData<Task[]>(keys.tasks, (all) =>
        all?.map((item) => (item.id === updated.id ? updated : item)),
      )
      void queryClient.invalidateQueries({ queryKey: ['daily-plan'] })
      void queryClient.invalidateQueries({ queryKey: ['projects'] })
    },
    onError: () => void queryClient.invalidateQueries({ queryKey: keys.tasks }),
  })

  const remove = useMutation({
    mutationFn: async () =>
      unwrap(
        await client.DELETE('/api/v1/tasks/{task_id}', {
          params: {
            path: { task_id: id },
            query: { expected_version: task!.version },
          },
        }),
      ),
    onSuccess: () => {
      void queryClient.invalidateQueries()
      router.back()
    },
  })

  if (!task) {
    return tasks.isPending ? null : (
      <EmptyState title="Task not found" body="It may have been deleted." />
    )
  }

  const done = task.status === 'completed'
  const textChanged = title.trim() !== task.title || description !== task.description
  const quickDates = [
    { label: 'Today', value: endOfDay(0) },
    { label: 'Tomorrow', value: endOfDay(1) },
    { label: 'Next week', value: endOfDay(7) },
  ]
  // Material date picker, then time; keeps the current time when only the day changes.
  const pickDue = () => {
    const current = task.due_at ? new Date(task.due_at) : new Date(endOfDay(0))
    DateTimePickerAndroid.open({
      value: current,
      mode: 'date',
      onChange: (event, day) => {
        if (event.type !== 'set' || !day) return
        DateTimePickerAndroid.open({
          value: day,
          mode: 'time',
          is24Hour: true,
          onChange: (timeEvent, time) => {
            if (timeEvent.type !== 'set' || !time) return
            save.mutate({ due_at: time.toISOString() })
          },
        })
      },
    })
  }

  const confirmDelete = () =>
    Alert.alert('Delete this task?', 'Subtasks and its schedule are removed too.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: () => remove.mutate(),
      },
    ])
  const error = save.error ?? remove.error

  return (
    <View style={[styles.screen, { backgroundColor: colors.surface }]}>
      <Stack.Screen
        options={{
          title: '',
          headerRight: () =>
            textChanged ? (
              <Pressable
                accessibilityRole="button"
                onPress={() => title.trim() && save.mutate({ title: title.trim(), description })}
                style={styles.headerButton}
              >
                {save.isPending ? (
                  <ActivityIndicator color={colors.primary} />
                ) : (
                  <Text style={[type.supportStrong, { color: colors.primary }]}>Save</Text>
                )}
              </Pressable>
            ) : null,
        }}
      />
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ paddingBottom: space.xxl }}
      >
        {error ? (
          <Text style={[type.support, styles.pad, { color: colors.error }]}>
            {describeError(error)}
          </Text>
        ) : null}
        <TextInput
          underlineColorAndroid="transparent"
          value={title}
          onChangeText={setTitle}
          multiline
          cursorColor={colors.buoy}
          selectionColor={colors.primaryContainer}
          style={[type.title, styles.title, { color: colors.onSurface }, done && styles.struck]}
          accessibilityLabel="Title"
        />
        {/* The border lives on a wrapper: a bordered Android TextInput keeps its native underline. */}
        <View style={[styles.description, { borderColor: colors.outline }]}>
          <TextInput
            underlineColorAndroid="transparent"
            value={description}
            onChangeText={setDescription}
            multiline
            placeholder="Add details"
            placeholderTextColor={colors.onSurfaceVariant}
            cursorColor={colors.buoy}
            selectionColor={colors.primaryContainer}
            style={[type.body, styles.descriptionInput, { color: colors.onSurface }]}
            accessibilityLabel="Details"
            textAlignVertical="top"
          />
        </View>

        <Pressable
          accessibilityRole="button"
          onPress={() => save.mutate({ status: done ? 'todo' : 'completed' })}
          android_ripple={{ color: colors.primaryContainer }}
          style={[
            styles.complete,
            {
              backgroundColor: done ? colors.surfaceContainer : colors.primary,
            },
          ]}
        >
          <Icon
            name={done ? 'undo' : 'check'}
            color={done ? colors.onSurface : colors.onPrimary}
            size={20}
          />
          <Text style={[type.bodyStrong, { color: done ? colors.onSurface : colors.onPrimary }]}>
            {done ? 'Reopen' : 'Complete'}
          </Text>
        </Pressable>

        <SectionLabel>Due</SectionLabel>
        <View style={styles.chips}>
          {quickDates.map((option) => (
            <Chip
              key={option.label}
              label={option.label}
              selected={sameDay(task.due_at, option.value)}
              onPress={() => save.mutate({ due_at: option.value })}
            />
          ))}
          <Chip
            label="Other date…"
            selected={
              Boolean(task.due_at) && !quickDates.some((o) => sameDay(task.due_at, o.value))
            }
            onPress={pickDue}
          />
          <Chip
            label="None"
            selected={!task.due_at}
            onPress={() => save.mutate({ due_at: null })}
          />
        </View>
        {task.due_at ? (
          <Text
            style={[type.support, styles.pad, styles.dueLine, { color: colors.onSurfaceVariant }]}
          >
            {`${new Date(task.due_at).toLocaleDateString(undefined, { dateStyle: 'full' })} at ${formatTime(new Date(task.due_at))}`}
          </Text>
        ) : null}

        <SectionLabel>Priority</SectionLabel>
        <View style={styles.chips}>
          {PRIORITIES.map((option) => (
            <Chip
              key={option.value}
              label={option.label}
              selected={task.priority === option.value}
              onPress={() => save.mutate({ priority: option.value })}
            />
          ))}
        </View>

        <SectionLabel>Project</SectionLabel>
        <View style={styles.chips}>
          <Chip
            label="Inbox"
            selected={!task.project_id}
            onPress={() => save.mutate({ project_id: null })}
          />
          {(projects.data ?? [])
            .filter((project) => project.status !== 'archived')
            .map((project) => (
              <Chip
                key={project.id}
                label={project.name}
                selected={task.project_id === project.id}
                onPress={() => save.mutate({ project_id: project.id })}
              />
            ))}
        </View>

        {task.labels.length ? (
          <>
            <SectionLabel>Labels</SectionLabel>
            <Text style={[type.body, styles.pad, { color: colors.onSurface }]}>
              {task.labels.join(', ')}
            </Text>
          </>
        ) : null}

        <Pressable
          onPress={confirmDelete}
          accessibilityRole="button"
          style={[styles.delete, styles.pad]}
        >
          <Icon name="delete" color={colors.error} size={20} />
          <Text style={[type.supportStrong, { color: colors.error }]}>Delete task</Text>
        </Pressable>
      </ScrollView>
    </View>
  )
}

function Chip({
  label,
  selected,
  onPress,
}: {
  label: string
  selected: boolean
  onPress: () => void
}) {
  const colors = useColors()
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityState={{ selected }}
      onPress={onPress}
      android_ripple={{ color: colors.surfaceContainerHigh }}
      style={[
        styles.chip,
        selected
          ? {
              backgroundColor: colors.primaryContainer,
              borderColor: colors.primaryContainer,
            }
          : { borderColor: colors.outlineStrong },
      ]}
    >
      {selected ? <Icon name="check" color={colors.onPrimaryContainer} size={18} /> : null}
      <Text
        style={[
          type.supportStrong,
          { color: selected ? colors.onPrimaryContainer : colors.onSurface },
        ]}
      >
        {label}
      </Text>
    </Pressable>
  )
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  pad: { paddingHorizontal: gutter },
  dueLine: { paddingTop: space.sm },
  headerButton: {
    minHeight: 48,
    minWidth: 48,
    justifyContent: 'center',
    alignItems: 'center',
  },
  title: {
    paddingHorizontal: gutter,
    paddingTop: space.xs,
    paddingBottom: space.sm,
  },
  struck: { textDecorationLine: 'line-through' },
  description: { marginHorizontal: gutter, borderWidth: 1, borderRadius: 12 },
  descriptionInput: { padding: space.md, minHeight: 88 },
  complete: {
    marginHorizontal: gutter,
    marginTop: space.lg,
    minHeight: 48,
    borderRadius: 24,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: space.sm,
    overflow: 'hidden',
  },
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: space.sm,
    paddingHorizontal: gutter,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    minHeight: 40,
    paddingHorizontal: space.md,
    borderRadius: 8,
    borderWidth: 1,
    overflow: 'hidden',
  },
  delete: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
    minHeight: 48,
    marginTop: space.xxl,
  },
})
