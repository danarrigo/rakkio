import { useMutation, useQueryClient } from '@tanstack/react-query'
import { router } from 'expo-router'
import { useMemo, useState } from 'react'
import { ActivityIndicator, Pressable, StyleSheet, Text, TextInput, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

import { analyzeQuickCapture } from '../../../web/src/quick-capture'
import { client, describeError, unwrap } from '@/api/client'
import { Icon } from '@/components/Icon'
import { useProjects } from '@/projects/data'
import { gutter, space, type, useColors } from '@/theme'
import { keys } from '@/today/data'

const PRIORITY_NAMES = { urgent: 'Urgent', high: 'High', medium: 'Medium', low: 'Low' } as const

function dueIso(date: string, time = '23:59') {
  return new Date(`${date}T${time}:00`).toISOString()
}

function when(value: string) {
  return new Date(value).toLocaleString(undefined, {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  })
}

export default function CaptureScreen() {
  const colors = useColors()
  const insets = useSafeAreaInsets()
  const queryClient = useQueryClient()
  const projects = useProjects()
  const [text, setText] = useState('')
  const analysis = useMemo(
    () => analyzeQuickCapture(text, new Date(), projects.data ?? []),
    [text, projects.data],
  )
  const parsed = analysis.result
  const project = projects.data?.find((item) => item.id === parsed.projectId)

  const create = useMutation({
    mutationFn: async () =>
      unwrap(
        await client.POST('/api/v1/tasks', {
          body: {
            title: parsed.title,
            project_id: parsed.projectId,
            due_at: parsed.dueDate ? dueIso(parsed.dueDate, parsed.dueTime) : null,
            scheduled_start: parsed.scheduledStart
              ? new Date(parsed.scheduledStart).toISOString()
              : null,
            scheduled_end: parsed.scheduledEnd ? new Date(parsed.scheduledEnd).toISOString() : null,
            priority: parsed.priority ?? 'medium',
            labels: parsed.labels,
            status: 'todo',
          },
        }),
      ),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: keys.tasks })
      router.back()
    },
  })

  const chips = [
    parsed.scheduledStart && {
      icon: 'schedule' as const,
      text: `Block ${when(parsed.scheduledStart)}`,
    },
    parsed.dueDate && {
      icon: 'event' as const,
      text: `Due ${when(dueIso(parsed.dueDate, parsed.dueTime))}`,
    },
    project && { icon: 'folder' as const, text: project.name },
    parsed.priority && { icon: 'flag' as const, text: PRIORITY_NAMES[parsed.priority] },
    ...parsed.labels.map((label) => ({ icon: 'sell' as const, text: label })),
  ].filter(Boolean) as { icon: 'schedule' | 'event' | 'folder' | 'flag' | 'sell'; text: string }[]

  const canSave = parsed.title.length > 0 && !create.isPending

  return (
    <View style={[styles.screen, { paddingTop: insets.top, backgroundColor: colors.surface }]}>
      <View style={styles.bar}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Close"
          onPress={() => router.back()}
          android_ripple={{ color: colors.surfaceContainerHigh, borderless: true, radius: 24 }}
          style={styles.iconButton}
        >
          <Icon name="close" color={colors.onSurface} />
        </Pressable>
        <Text style={[type.title, styles.barTitle, { color: colors.onSurface }]}>Capture</Text>
        <Pressable
          accessibilityRole="button"
          disabled={!canSave}
          onPress={() => create.mutate()}
          android_ripple={{ color: colors.primaryContainer }}
          style={[
            styles.save,
            { backgroundColor: canSave ? colors.primary : colors.surfaceContainerHigh },
          ]}
        >
          {create.isPending ? <ActivityIndicator size="small" color={colors.onPrimary} /> : null}
          <Text
            style={[
              type.supportStrong,
              { color: canSave ? colors.onPrimary : colors.onSurfaceVariant },
            ]}
          >
            Save
          </Text>
        </Pressable>
      </View>

      <TextInput
        underlineColorAndroid="transparent"
        autoFocus
        multiline
        value={text}
        onChangeText={setText}
        placeholder="What needs doing?"
        placeholderTextColor={colors.onSurfaceVariant}
        cursorColor={colors.buoy}
        selectionColor={colors.primaryContainer}
        returnKeyType="done"
        submitBehavior="submit"
        onSubmitEditing={() => canSave && create.mutate()}
        style={[styles.input, { color: colors.onSurface }]}
        accessibilityLabel="Task"
      />

      {parsed.title && parsed.title !== text.trim() ? (
        <View style={styles.savesAs}>
          <Text style={[type.label, { color: colors.onSurfaceVariant }]}>Saves as</Text>
          <Text style={[type.bodyStrong, { color: colors.onSurface }]}>{parsed.title}</Text>
        </View>
      ) : null}

      <View style={styles.chips}>
        {chips.map((chip) => (
          <View
            key={`${chip.icon}:${chip.text}`}
            style={[styles.chip, { borderColor: colors.outlineStrong }]}
          >
            <Icon name={chip.icon} color={colors.primary} size={18} />
            <Text style={[type.supportStrong, { color: colors.onSurface }]}>{chip.text}</Text>
          </View>
        ))}
      </View>

      {create.error ? (
        <Text style={[type.support, styles.hint, { color: colors.error }]}>
          {describeError(create.error)}
        </Text>
      ) : (
        <Text style={[type.support, styles.hint, { color: colors.onSurfaceVariant }]}>
          Type naturally: “report fri 9am p2 #Algoritma @lab” blocks Friday 9:00, sets high
          priority, files it in Algoritma and labels it lab.
        </Text>
      )}
    </View>
  )
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 64,
    paddingHorizontal: space.xs,
    gap: space.xs,
  },
  iconButton: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center' },
  barTitle: { flex: 1 },
  save: {
    minHeight: 40,
    paddingHorizontal: space.xl,
    marginRight: space.md,
    borderRadius: 20,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
    overflow: 'hidden',
  },
  input: {
    fontSize: 22,
    lineHeight: 30,
    paddingHorizontal: gutter,
    paddingVertical: space.lg,
    minHeight: 96,
    textAlignVertical: 'top',
  },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm, paddingHorizontal: gutter },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    minHeight: 32,
    paddingHorizontal: space.md,
    borderRadius: 8,
    borderWidth: 1,
  },
  hint: { paddingHorizontal: gutter, marginTop: space.xl },
  savesAs: { paddingHorizontal: gutter, paddingBottom: space.md, gap: 2 },
})
